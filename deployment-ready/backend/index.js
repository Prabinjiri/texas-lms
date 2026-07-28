const express = require("express");
const app = express();

// Status route at the very top
app.get("/api/status", (req, res) => {
  res.json({
    status: "ok",
    api: "running (pre-check v3)",
    timestamp: new Date().toISOString(),
    node: process.version,
    port: process.env.PORT || 'not-set'
  });
});

const cors = require("cors");
const dotenv = require("dotenv");
const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const http = require("http");
const { Server } = require("socket.io");
const { uploadTrainingDocument, triggerAiAutoReply, deleteTrainingDocument, syncDocumentStatuses } = require("./ai_agent");

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // allow all or lock down in production
    methods: ["GET", "POST"]
  }
});

// Expose io globally so other endpoints can emit events
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });

  // Handle incoming web chat from the widget
  socket.on('web_chat_message', async (data) => {
    const { sessionId, content } = data;
    try {
      let contact = await prisma.chatContact.findUnique({ where: { platformId: sessionId } });
      if (!contact) {
        contact = await prisma.chatContact.create({
          data: { platformId: sessionId, platform: 'website', name: 'Website Visitor' }
        });
      }

      let conversation = await prisma.chatConversation.findFirst({
        where: { contactId: contact.id, status: 'Open' }
      });
      if (!conversation) {
        conversation = await prisma.chatConversation.create({
          data: { contactId: contact.id, status: 'Open' }
        });
      }

      const msg = await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderType: 'contact',
          content: content
        }
      });

      // Notify agents
      io.emit('new_inbound_message', { message: msg, contact, conversation });

      // Trigger AI
      if (conversation.botActive) {
        triggerAiAutoReply(conversation, content, io);
      }
    } catch (err) {
      console.error('Socket web_chat_message error:', err);
    }
  });
});

dotenv.config();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === "production" ? null : "dev-secret-change-me");

if (!JWT_SECRET) {
  console.error("JWT_SECRET is required in production.");
  process.exit(1);
}

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

let prisma;
try {
  prisma = new PrismaClient();
} catch (e) {
  console.error("Prisma init error:", e);
}

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// ── Email transporter (nodemailer) ──────────────────────────────────────────
// Note: We use a wrapper to ensure settings are fresh from DB when sending
let emailTransporter = null;

async function getTransporter() {
  const settings = await prisma.systemSetting.findMany({
    where: { key: { in: ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_secure'] } }
  });
  const getConfig = (key) => settings.find(s => s.key === key)?.value;

  const host = getConfig('smtp_host') || process.env.EMAIL_HOST;
  const port = parseInt(getConfig('smtp_port') || process.env.EMAIL_PORT || "587");
  const user = getConfig('smtp_user') || process.env.EMAIL_USER;
  const pass = getConfig('smtp_pass') || process.env.EMAIL_PASS;
  const secure = getConfig('smtp_secure') === 'true' || process.env.EMAIL_SECURE === 'true';

  if (!host || !user) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    tls: { rejectUnauthorized: false }
  });
}

// SMTP connection is verified on demand or in background

/**
 * Utility helper — call anywhere in the server to send an email.
 * @param {string} to       - recipient address(es), comma-separated
 * @param {string} subject  - email subject
 * @param {string} html     - HTML body
 * @param {string} [text]   - plain-text fallback (auto-generated if omitted)
 */
async function sendEmail(to, subject, html, text) {
  const transporter = await getTransporter();
  if (!transporter) throw new Error("Email system is not configured.");

  const settings = await prisma.systemSetting.findMany({
    where: { key: { in: ['smtp_from_name', 'smtp_user'] } }
  });
  const fromName = settings.find(s => s.key === 'smtp_from_name')?.value || "Texas College";
  const fromEmail = settings.find(s => s.key === 'smtp_user')?.value || process.env.EMAIL_USER;

  return transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]+>/g, ""),
  });
}
// ────────────────────────────────────────────────────────────────────────────

const allowedOrigins = [
  'https://tenleads.com',
  'https://www.tenleads.com',
  'https://api.tenleads.com',
  'https://lead.texascollegenepal.com',
  'https://leads.texascollegenepal.com',
  'http://localhost:5173',
  'http://localhost:3000'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    const isAllowed = allowedOrigins.includes(origin) ||
      origin.endsWith('.texascollegenepal.com') ||
      origin.endsWith('.tenleads.com');
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-HTTP-Method-Override'],
  credentials: true,
  maxAge: 86400
}));


app.use((req, res, next) => {
  let methodOverride = req.headers["x-http-method-override"] || (req.query && req.query._method);
  if (!methodOverride && req.url && req.url.includes("?")) {
    const queryPart = req.url.split("?")[1];
    const match = queryPart.match(/(?:^|&)_method=([^&]+)/);
    if (match) {
      methodOverride = match[1];
    }
  }
  if (req.method === "POST" && methodOverride) {
    const targetMethod = methodOverride.toUpperCase();
    if (["PUT", "DELETE", "PATCH"].includes(targetMethod)) {
      req.method = targetMethod;
    }
  }
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Multer storage config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  }
});

const upload = multer({ storage: storage });

app.use("/uploads", express.static(uploadDir));

console.log("Middleware loaded...");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Access token required" });

  jwt.verify(token, JWT_SECRET, async (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid token" });
    req.user = user;
    if (req.user.role) req.user.role = req.user.role.trim();
    req.user.normalizedRole = req.user.role?.trim().toLowerCase() || "";

    try {
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (dbUser && dbUser.roleId) {
        const role = await prisma.role.findUnique({ where: { id: dbUser.roleId } });
        if (role && role.permissions) {
          try {
            req.user.permissions = JSON.parse(role.permissions);
            if (!Array.isArray(req.user.permissions)) req.user.permissions = [];
          } catch (e) {
            console.error('Error parsing role permissions:', e);
            req.user.permissions = [];
          }
        } else {
          req.user.permissions = [];
        }
      } else {
        req.user.permissions = [];
      }
    } catch (error) {
      console.error("Error in authenticateToken database lookup:", error);
      req.user.permissions = [];
    }

    next();
  });
};

const normalizeRole = (value) => value?.trim().toLowerCase() || "";
const hasPermission = (req, permission) => Array.isArray(req.user?.permissions) && req.user.permissions.includes(permission);
const isRole = (req, roleName) => normalizeRole(req.user?.role) === normalizeRole(roleName);
const isAdminRole = (req) => isRole(req, "admin");
const isAgentRole = (req) => isRole(req, "agent");
const isCallCenterRole = (req) => ["callcenter", "call center", "call center supervisor"].some(role => isRole(req, role));
const isCounselorRole = (req) => ["counselor", "counsellor"].some(role => isRole(req, role));
const requireRole = (...roles) => (req, res, next) => {
  const allowed = roles.some(role => isRole(req, role));
  if (!allowed) {
    return res.status(403).json({ error: "Access denied" });
  }
  next();
};
const requireAnyPermission = (...permissions) => (req, res, next) => {
  const allowed = permissions.some(permission => hasPermission(req, permission));
  if (!allowed) {
    return res.status(403).json({ error: "Access denied" });
  }
  next();
};

const isHashedPassword = (value) => typeof value === 'string' && /^\$2[aby]\$/.test(value);

const comparePassword = async (plainPassword, storedPassword) => {
  if (!plainPassword || !storedPassword) return false;
  if (isHashedPassword(storedPassword)) {
    return bcrypt.compare(plainPassword, storedPassword);
  }
  return plainPassword === storedPassword;
};

const hashPassword = async (plainPassword) => bcrypt.hash(plainPassword, 12);

const logActivity = async (user, ip, action, entity, entityId = null, details = null) => {
  try {
    const userId = user?.id || null;
    const userName = user?.fullName || user?.username || 'System';

    await prisma.activityLog.create({
      data: {
        userId,
        userName,
        action,
        entity,
        entityId: entityId ? String(entityId) : null,
        details: typeof details === 'object' ? JSON.stringify(details) : details,
        ipAddress: ip || null
      }
    });
  } catch (error) {
    console.error("Failed to log activity:", error);
  }
};

// Test route
// Removed old status route for debugging

// ── Upload endpoint ─────────────────────────────────────────────────────────
app.post("/api/upload/brochure", authenticateToken, upload.single("brochure"), (req, res) => {
  console.log("POST /api/upload/brochure hit by user:", req.user.username);
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// ── Email test endpoint (Admin only) ─────────────────────────────────────────
// POST /api/email/test  { to, subject?, body? }
app.post("/api/email/test", authenticateToken, requireRole("admin"), async (req, res) => {
  const { to, subject, body } = req.body;
  if (!to) return res.status(400).json({ error: "'to' field is required" });

  try {
    const info = await sendEmail(
      to,
      subject || "Texas College LMS – Test Email",
      body || `<p>This is a test email from the Texas College LMS system.</p><p>If you received this, SMTP is configured correctly. ✅</p>`
    );
    res.json({ success: true, messageId: info.messageId });
  } catch (err) {
    console.error("Test email error:", err);
    res.status(500).json({ error: "Failed to send email", details: err.message });
  }
});
// ─────────────────────────────────────────────────────────────────────────────

// Debug: Get all users
app.get("/api/debug/users", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const users = await prisma.user.findMany();
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Basic Login Route
app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await prisma.user.findUnique({
      where: { username },
      include: { assignedPrograms: true }
    });
    if (!user) {
      console.log(`[Login] Failed: User not found - ${username}`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      console.log(`[Login] Failed: Incorrect password for ${username}`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (!isHashedPassword(user.password)) {
      const hashedPassword = await hashPassword(password);
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword }
      });
    }

    let permissions = [];
    if (user.roleId) {
      try {
        const role = await prisma.role.findUnique({ where: { id: user.roleId } });
        permissions = role && role.permissions ? JSON.parse(role.permissions) : [];
      } catch (error) {
        console.error("Failed to parse permissions", error);
      }
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role?.trim(),
        fullName: user.fullName,
      },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    // Update presence fields
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), lastActiveAt: new Date(), isOnline: true, totalIdleMs: 0 }
    });
    await logActivity(user, req.ip, "LOGIN", "User", user.id, "User logged in");

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role?.trim(),
        fullName: user.fullName,
        extension: user.extension,
        sipPassword: user.sipPassword,
        permissions: permissions,
        assignedPrograms: user.assignedPrograms || [],
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error", details: error.message });
  }
});

// Change Password
app.post("/api/auth/change-password", authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ error: "Incorrect current password" });
    }

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    await logActivity(user, req.ip, "UPDATE", "User", user.id, "User changed their password");

    res.json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all students matching filters
// Reassign Request — non-admin users request admin to change counselor or call center
app.post("/api/students/:id/reassign-request", authenticateToken, async (req, res) => {
  try {
    const { type, reason } = req.body; // type: 'counselor' | 'callcenter'
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
      select: { studentNumber: true, fullName: true, councelorName: true, assignedCallCenter: true }
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const label = type === 'counselor' ? 'Counselor' : 'Call Center';
    const currentValue = type === 'counselor' ? student.councelorName : student.assignedCallCenter;
    const details = `REASSIGN REQUEST — ${req.user.fullName} (${req.user.role}) requests ${label} reassignment for student #${student.studentNumber} (${student.fullName}). Current ${label}: "${currentValue || 'None'}". Reason: ${reason || 'Not provided'}`;

    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        userName: req.user.fullName,
        action: 'REASSIGN_REQUEST',
        entity: 'Student',
        entityId: String(student.studentNumber),
        details,
        ipAddress: req.ip
      }
    });
    res.json({ ok: true, message: `Reassignment request sent to admin for ${student.fullName}` });
  } catch (err) {
    console.error('Reassign request error:', err);
    res.status(500).json({ error: 'Failed to submit request' });
  }
});


// Heartbeat — call every 30s to mark user as active
app.post("/api/auth/heartbeat", authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { lastActiveAt: true, totalIdleMs: true } });

    let idleAccumulation = 0;
    if (user?.lastActiveAt) {
      const gapMs = now.getTime() - new Date(user.lastActiveAt).getTime();
      // Heartbeat fires every ~15s; if gap > 35s, the caller was away/idle
      const IDLE_THRESHOLD_MS = 35 * 1000;
      if (gapMs > IDLE_THRESHOLD_MS) {
        idleAccumulation = gapMs - IDLE_THRESHOLD_MS; // Only count the extra time beyond normal heartbeat
      }
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        lastActiveAt: now,
        isOnline: true,
        totalIdleMs: { increment: idleAccumulation }
      }
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Heartbeat failed" });
  }
});

// Logout — mark user offline
app.post("/api/auth/logout", authenticateToken, async (req, res) => {
  try {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { isOnline: false, lastActiveAt: new Date() }
    });
    await logActivity(req.user, req.ip, "LOGOUT", "User", req.user.id, "User logged out");
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Logout failed" });
  }
});


app.get("/api/students", authenticateToken, async (req, res) => {
  try {
    const filter = req.query.filter || "all";
    console.log(`[StudentsAPI] Fetching students with filter: "${filter}"`);
    // 1. Build conditions array
    const conditions = [];

    // Deletion status
    if (filter === 'deleted') {
      conditions.push({ isDeleted: true });
    } else {
      conditions.push({ isDeleted: false });
    }

    // Role-based Program Level Security
    if (!isAdminRole(req) && !isAgentRole(req) && !isCallCenterRole(req)) {
      const userWithPrograms = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { assignedPrograms: true }
      });

      if (userWithPrograms && userWithPrograms.assignedPrograms.length > 0) {
        const programIds = userWithPrograms.assignedPrograms.map(p => p.id);
        conditions.push({ studyProgramId: { in: programIds } });
      }
    }

    // 2. Apply UI Filters
    switch (filter) {
      case "pending": // Legacy pending just in case
      case "pending-counselor":
        conditions.push({
          OR: [{ councelorName: null }, { councelorName: "" }]
        });
        break;
      case "pending-callcenter":
        conditions.push({
          OR: [{ assignedCallCenter: null }, { assignedCallCenter: "" }]
        });
        break;
      case "assigned":
        conditions.push({
          OR: [
            { NOT: { OR: [{ councelorName: null }, { councelorName: "" }] } },
            { NOT: { OR: [{ assignedCallCenter: null }, { assignedCallCenter: "" }] } }
          ]
        });
        break;
      case "visited":
        conditions.push({ visits: { some: {} } });
        break;
      case "admitted":
        conditions.push({ zone: { name: "Admitted" } });
        break;
      case "mystudents":
        conditions.push({
          OR: [
            { agentSourceDetails: req.user.fullName },
            { councelorName: req.user.fullName },
            { assignedCallCenter: req.user.fullName }
          ]
        });
        break;
      case "idle":
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        conditions.push({
          isAdmitted: false,
          OR: [
            { updatedAt: { lte: sevenDaysAgo } },
            { AND: [{ updatedAt: null }, { createdAt: { lte: sevenDaysAgo } }] }
          ]
        });
        break;
      case "calllist":
        conditions.push({ assignedCallCenter: req.user.fullName });
        break;
      case "todays_queue":
        const todayStartVQ = new Date();
        todayStartVQ.setHours(0, 0, 0, 0);
        const todayEndVQ = new Date(todayStartVQ);
        todayEndVQ.setDate(todayEndVQ.getDate() + 1);
        conditions.push({
          OR: [
            { plannedVisitDate: { gte: todayStartVQ, lt: todayEndVQ } },
            { visits: { some: { visitDate: { gte: todayStartVQ, lt: todayEndVQ } } } }
          ]
        });
        break;
      case "followup":
        conditions.push({
          nextFollowUpDate: { not: null }
        });
        conditions.push({ councelorName: req.user.fullName });
        break;
      case "references":
        conditions.push({ source: "Reference" });
        break;
      case "campus-visitors":
        conditions.push({ source: "College Visit" });
        break;
      case "visiting":
        const visitNow = new Date();
        const visitTodayStart = new Date(visitNow);
        visitTodayStart.setHours(0, 0, 0, 0);

        // This week end (Saturday night)
        const visitEndOfWeek = new Date(visitTodayStart);
        visitEndOfWeek.setDate(visitTodayStart.getDate() + (6 - visitTodayStart.getDay()));
        visitEndOfWeek.setHours(23, 59, 59, 999);

        conditions.push({
          plannedVisitDate: {
            gte: visitTodayStart,
            lte: visitEndOfWeek
          }
        });
        console.log(`[VisitingFilter] Date Range: ${visitTodayStart.toISOString()} to ${visitEndOfWeek.toISOString()}`);
        break;
      case "hot":
        conditions.push({ 
          OR: [
            { leadTier: "Hot" },
            { zone: { name: "Green" } }
          ]
        });
        conditions.push({ councelorName: req.user.fullName });
        break;
    }

    const normalizedRole = req.user.role?.trim().toLowerCase() || "";
    const isAdmin = normalizedRole === "admin";
    const isCallCenter = normalizedRole === "callcenter" || normalizedRole === "call center";
    const isAgent = normalizedRole === "agent";
    const isCounselor = normalizedRole === "counselor" || normalizedRole === "counsellor";

    // 3. Role-based forced filtering (Row Level Security Overlays)
    if (isAdmin) {
      // Admin sees everything
    } else if (isAgent) {
      // Agents only see students they sourced or are counseling
      conditions.push({
        OR: [
          { agentSourceDetails: req.user.fullName },
          { councelorName: req.user.fullName }
        ]
      });
    } else if (isCallCenter) {
      if (filter === "pending" || filter === "pending-counselor") return res.json([]);
      if (filter !== "pending-callcenter") {
        conditions.push({ assignedCallCenter: req.user.fullName });
      }
    } else if (isCounselor || (req.user.permissions && req.user.permissions.includes('view_assigned_students'))) {
      if (filter === "followup" && req.user.permissions.includes('view_all_followups')) {
        // Can see all follow-ups in their programs
      } else if (filter !== "all" && !filter.startsWith("pending") && filter !== "mystudents") {
        // For specific filters, we already added specific logic or we force assignment
        // But let's ensure they generally only see what they are assigned to if they aren't a "Head"
        const isHead = normalizedRole.includes('head');
        if (!isHead) {
          conditions.push({
            OR: [
              { councelorName: req.user.fullName },
              { agentSourceDetails: req.user.fullName },
              { assignedCallCenter: req.user.fullName }
            ]
          });
        }
      }
    }

    // Create the final where clause
    let whereClause = { AND: conditions };

    if (req.query.zone) {
      const zoneFilter = { zone: { name: req.query.zone } };
      if (Object.keys(whereClause).length === 0) {
        whereClause = zoneFilter;
      } else {
        whereClause = { AND: [whereClause, zoneFilter] };
      }
    }

    if (req.query.location) {
      const locFilter = { location: req.query.location };
      if (Object.keys(whereClause).length === 0) {
        whereClause = locFilter;
      } else {
        whereClause = { AND: [whereClause, locFilter] };
      }
    }

    if (req.query.source) {
      const sourceFilter = { source: req.query.source };
      if (Object.keys(whereClause).length === 0) {
        whereClause = sourceFilter;
      } else {
        whereClause = { AND: [whereClause, sourceFilter] };
      }
    }

    if (req.query.program) {
      const programId = parseInt(req.query.program);
      if (!isNaN(programId)) {
        const programFilter = { studyProgramId: programId };
        if (Object.keys(whereClause).length === 0) {
          whereClause = programFilter;
        } else {
          whereClause = { AND: [whereClause, programFilter] };
        }
      }
    }

    if (req.query.startDate || req.query.endDate) {
      const dateFilter = {};
      if (req.query.startDate) {
        dateFilter.gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const end = new Date(req.query.endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.lte = end;
      }
      const entryDateFilter = { entryDate: dateFilter };
      if (Object.keys(whereClause).length === 0) {
        whereClause = entryDateFilter;
      } else {
        whereClause = { AND: [whereClause, entryDateFilter] };
      }
    }

    if (req.query.callStatus) {
      let callFilter;
      if (req.query.callStatus === 'uncalled') {
        callFilter = { calls: { none: {} } };
      } else if (req.query.callStatus === 'received') {
        callFilter = { calls: { some: { callStatus: 'Call Received' } } };
      } else if (req.query.callStatus === 'not_received') {
        callFilter = { calls: { some: { callStatus: { not: 'Call Received' } } } };
      }

      if (callFilter) {
        if (Object.keys(whereClause).length === 0) {
          whereClause = callFilter;
        } else {
          whereClause = { AND: [whereClause, callFilter] };
        }
      }
    }

    let orderByClause = { entryDate: "desc" };
    if (filter === "followup") {
      orderByClause = { nextFollowUpDate: "asc" };
    }

    const students = await prisma.student.findMany({
      where: whereClause,
      include: {
        studyProgram: true,
        zone: true,
        intake: true,
        calls: true,
        visits: true
      },
      orderBy: orderByClause,
    });
    res.json(students);
  } catch (error) {
    console.error("Students fetch error:", error);
    res.status(500).json({ error: "Server error", details: error.message });
  }
});

// Call Center Dashboard
app.get("/api/dashboard/callcenter-dashboard", authenticateToken, async (req, res) => {
  try {
    if (!isAdminRole(req) && !isCallCenterRole(req)) {
      return res.status(403).json({ error: "Access denied" });
    }

    let whereClause = { assignedCallCenter: req.user.fullName };
    if (isRole(req, "call center supervisor") || isAdminRole(req)) {
      const agents = await prisma.user.findMany({
        where: { role: { in: ["Call Center", "CallCenter", "Call Center Supervisor"] } },
        select: { fullName: true }
      });
      const agentNames = agents.map(a => a.fullName);
      whereClause = { assignedCallCenter: { in: agentNames } };
    }

    const assignedStudents = await prisma.student.findMany({
      where: {
        ...whereClause,
        isDeleted: false
      },
      include: {
        calls: true,
        studyProgram: true,
        visits: true,
        zone: true
      }
    });

    // Date boundaries for today and tomorrow (server local time, start of day)
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrowEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);

    const totalAssigned = assignedStudents.length;
    const called = assignedStudents.filter(s => s.calls && s.calls.length > 0).length;
    const leftToCall = totalAssigned - called;
    const isNotAdmitted = (s) => s.zone?.name?.toLowerCase() !== 'admitted';
    const visitingToday = assignedStudents.filter(s => s.plannedVisitDate && new Date(s.plannedVisitDate) >= todayStart && new Date(s.plannedVisitDate) < todayEnd).length;
    const followUpToday = assignedStudents.filter(s => isNotAdmitted(s) && s.nextFollowUpDate && new Date(s.nextFollowUpDate) >= todayStart && new Date(s.nextFollowUpDate) < todayEnd).length;
    const visitingTomorrow = assignedStudents.filter(s => s.plannedVisitDate && new Date(s.plannedVisitDate) >= todayEnd && new Date(s.plannedVisitDate) < tomorrowEnd).length;
    const dayOfWeek = now.getDay();
    const thisWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek); // Sunday
    const thisWeekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 6); // Up to Friday 23:59:59 (so < Saturday 00:00:00)
    const thisWeek = assignedStudents.filter(s => {
      const pv = s.plannedVisitDate ? new Date(s.plannedVisitDate) : null;
      const fu = s.nextFollowUpDate ? new Date(s.nextFollowUpDate) : null;
      const pvValid = pv && pv >= thisWeekStart && pv < thisWeekEnd;
      const fuValid = isNotAdmitted(s) && fu && fu >= thisWeekStart && fu < thisWeekEnd;
      return pvValid || fuValid;
    }).length;
    const upcomingVisits = assignedStudents.filter(s => {
      const pv = s.plannedVisitDate ? new Date(s.plannedVisitDate) : null;
      const fu = s.nextFollowUpDate ? new Date(s.nextFollowUpDate) : null;
      const pvValid = pv && pv >= todayStart;
      const fuValid = isNotAdmitted(s) && fu && fu >= todayStart;
      return pvValid || fuValid;
    }).length;

    res.json({
      stats: { totalAssigned, called, leftToCall, visitingToday, followUpToday, visitingTomorrow, thisWeek, upcomingVisits },
      students: assignedStudents,
    });
  } catch (error) {
    console.error("Call center dashboard error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Program Summary for Program Heads / Dept Heads
app.get("/api/dashboard/program-summary-all", authenticateToken, async (req, res) => {
  try {
    const programs = await prisma.studyProgram.findMany();
    const summaries = await Promise.all(programs.map(async (program) => {
      const [studentCount, admittedCount, visitCount, hotLeads] = await Promise.all([
        prisma.student.count({ where: { studyProgramId: program.id, isDeleted: false } }),
        prisma.student.count({ 
          where: { 
            studyProgramId: program.id, 
            isDeleted: false,
            OR: [
              { isAdmitted: true },
              { zone: { name: 'Admitted' } }
            ]
          } 
        }),
        prisma.student.count({ where: { studyProgramId: program.id, visits: { some: {} }, isDeleted: false } }),
        prisma.student.count({ 
          where: { 
            studyProgramId: program.id, 
            isDeleted: false,
            OR: [
              { leadTier: 'Hot' },
              { zone: { name: 'Red' } }
            ]
          } 
        })
      ]);

      return {
        id: program.id,
        name: program.name,
        totalLeads: studentCount,
        admitted: admittedCount,
        visits: visitCount,
        hotLeads: hotLeads,
        conversionRate: studentCount > 0 ? Math.round((admittedCount / studentCount) * 100) : 0
      };
    }));
    summaries.sort((a, b) => b.totalLeads - a.totalLeads);
    res.json(summaries);
  } catch (err) {
    console.error("Error fetching all program summaries", err);
    res.status(500).json({ error: "Failed to fetch program summaries" });
  }
});

// Counselor-specific Program Summary
app.get("/api/dashboard/program-summary-counselor", authenticateToken, async (req, res) => {
  try {
    const counselorName = req.user.fullName || req.user.username;
    const programs = await prisma.studyProgram.findMany();
    const summaries = await Promise.all(programs.map(async (program) => {
      const [studentCount, admittedCount, visitCount, hotLeads] = await Promise.all([
        prisma.student.count({
          where: { studyProgramId: program.id, councelorName: counselorName, isDeleted: false }
        }),
        prisma.student.count({
          where: { 
            studyProgramId: program.id, 
            councelorName: counselorName, 
            isDeleted: false,
            OR: [
              { isAdmitted: true },
              { zone: { name: 'Admitted' } }
            ]
          }
        }),
        prisma.student.count({
          where: { studyProgramId: program.id, councelorName: counselorName, visits: { some: {} }, isDeleted: false }
        }),
        prisma.student.count({
          where: { 
            studyProgramId: program.id, 
            councelorName: counselorName, 
            isDeleted: false,
            OR: [
              { leadTier: 'Hot' },
              { zone: { name: 'Red' } }
            ]
          }
        })
      ]);

      return {
        id: program.id,
        name: program.name,
        totalLeads: studentCount,
        admitted: admittedCount,
        visits: visitCount,
        hotLeads: hotLeads,
        conversionRate: studentCount > 0 ? Math.round((admittedCount / studentCount) * 100) : 0
      };
    }));
    summaries.sort((a, b) => b.totalLeads - a.totalLeads);
    // Only return programs where the counselor has at least one lead
    res.json(summaries.filter(s => s.totalLeads > 0));
  } catch (err) {
    console.error("Error fetching counselor program summaries", err);
    res.status(500).json({ error: "Failed to fetch counselor program summaries" });
  }
});

app.get("/api/dashboard/program-summary/:programId", authenticateToken, async (req, res) => {
  try {
    const programId = parseInt(req.params.programId);
    if (!programId) return res.status(400).json({ error: "Invalid Program ID" });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [totalLeads, greenZone, yellowZone, redZone, admittedCount, visitingCount] = await Promise.all([
      prisma.student.count({ where: { studyProgramId: programId, isDeleted: false } }),
      prisma.student.count({ where: { studyProgramId: programId, isDeleted: false, zone: { name: "Green" } } }),
      prisma.student.count({ where: { studyProgramId: programId, isDeleted: false, zone: { name: "Yellow" } } }),
      prisma.student.count({ where: { studyProgramId: programId, isDeleted: false, zone: { name: "Red" } } }),
      prisma.student.count({ where: { studyProgramId: programId, isDeleted: false, isAdmitted: true } }),
      prisma.student.count({ where: { studyProgramId: programId, isDeleted: false, plannedVisitDate: { gte: todayStart } } }),
    ]);

    // Fetch program name
    const program = await prisma.studyProgram.findUnique({ where: { id: programId } });

    res.json({
      programName: program?.name || "Unknown Program",
      totalLeads,
      greenZone,
      yellowZone,
      redZone,
      admittedCount,
      visitingCount
    });
  } catch (error) {
    console.error("Program summary error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/students/:id/planned-visit — quickly save planned visit date
app.patch("/api/students/:id/planned-visit", authenticateToken, async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
    });
    if (!student) return res.status(404).json({ error: "Student not found" });
    if (isCallCenterRole(req) && !isRole(req, "call center supervisor") && student.assignedCallCenter !== req.user.fullName) {
      return res.status(403).json({ error: "Access denied" });
    }

    const { plannedVisitDate } = req.body;
    const updated = await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: {
        plannedVisitDate: plannedVisitDate ? new Date(plannedVisitDate) : null,
      },
    });

    await logActivity(req.user, req.ip, "UPDATE", "Student", student.studentNumber, `Updated planned visit date to ${plannedVisitDate || 'null'}`);

    res.json({ success: true, plannedVisitDate: updated.plannedVisitDate });
  } catch (err) {
    console.error("Planned visit update error:", err);
    res.status(500).json({ error: "Failed to update planned visit date" });
  }
});

app.patch("/api/students/:id/followup-date", authenticateToken, async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
    });
    if (!student) return res.status(404).json({ error: "Student not found" });

    const { nextFollowUpDate } = req.body;
    const updated = await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: {
        nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
      },
    });

    await logActivity(req.user, req.ip, "UPDATE", "Student", student.studentNumber, `Updated follow-up date to ${nextFollowUpDate || 'null'}`);

    res.json({ success: true, nextFollowUpDate: updated.nextFollowUpDate });
  } catch (err) {
    console.error("Follow-up date update error:", err);
    res.status(500).json({ error: "Failed to update follow-up date" });
  }
});

app.get("/api/students/:id/calls", authenticateToken, async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
      include: { calls: true },
    });

    if (!student) return res.status(404).json({ error: "Student not found" });
    if (isCallCenterRole(req) && !isRole(req, "call center supervisor") && student.assignedCallCenter !== req.user.fullName) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json(student.calls);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// AI Sentiment Analyzer helper — Enhanced NLP v2.1
function analyzeSentiment(text) {
  if (!text || text.trim().length === 0) return 'neutral';
  const val = text.toLowerCase().trim();
  
  // ── STEP 1: Check negation phrases FIRST (highest priority) ──
  // These override any positive keyword matches
  const strongNegativePatterns = [
    'not interested', 'no interest', 'not willing', 'not coming', 'won\'t come',
    'won\'t visit', 'don\'t call', 'do not call', 'stop calling', 'don\'t want',
    'not picking up', 'switched off', 'wrong number', 'fake number', 'fake lead',
    'already joined another', 'joined elsewhere', 'joined other college', 'joined other university',
    'already admitted', 'already enrolled', 'going abroad', 'went abroad',
    'not available', 'number not working', 'disconnected', 'not reachable',
    'refuses', 'refused', 'rejected', 'decline', 'declined',
    'rude', 'angry', 'complaint', 'very rude', 'abusive',
    'spam', 'scam', 'invalid', 'duplicate', 'dead lead',
    'no budget', 'can\'t afford', 'too expensive', 'not affordable',
    'changed mind', 'no longer interested', 'lost interest',
    'not suitable', 'doesn\'t want', 'does not want',
    'cancelled', 'postponed indefinitely', 'dropped out',
    'no response', 'no answer multiple times', 'unreachable'
  ];
  
  const strongPositivePatterns = [
    'coming for admission', 'coming for visit', 'coming tomorrow', 'coming today',
    'coming next week', 'coming soon', 'will come', 'will visit', 'plan to visit',
    'planning to visit', 'planning to come', 'ready to visit', 'ready to join',
    'wants to join', 'want to join', 'wants admission', 'want admission',
    'confirmed visit', 'confirmed admission', 'confirmed enrollment',
    'highly interested', 'very interested', 'very excited', 'super interested',
    'interested in admission', 'interested in study', 'interested in course',
    'interested in program', 'interested in joining', 'interested in college',
    'will apply', 'applied', 'submitted application', 'filled form',
    'fee inquiry', 'fee structure', 'asking about fees', 'payment inquiry',
    'scholarship inquiry', 'scholarship interested', 'financial aid',
    'wants brochure', 'requested info', 'asked for details',
    'parent interested', 'parents agree', 'family supports',
    'visit scheduled', 'appointment fixed', 'date confirmed',
    'admission plan', 'enrollment plan', 'ready to enroll',
    'deposit paid', 'fee paid', 'payment done', 'payment received',
    'documents submitted', 'docs ready', 'documents ready',
    'very positive', 'great response', 'excellent response',
    'counseling done', 'counseling completed', 'attended counseling',
    'campus tour done', 'campus visited', 'liked the campus',
    'will bring documents', 'bringing documents', 'coming with parents'
  ];
  
  let positiveScore = 0;
  let negativeScore = 0;
  let matched = new Set();
  
  // ── STEP 2: Check strong negative patterns first (higher weight) ──
  for (const phrase of strongNegativePatterns) {
    if (val.includes(phrase)) {
      negativeScore += 3.0;
      matched.add('neg:' + phrase);
    }
  }
  
  // ── STEP 3: Check strong positive patterns (higher weight) ──
  for (const phrase of strongPositivePatterns) {
    if (val.includes(phrase)) {
      positiveScore += 3.0;
      matched.add('pos:' + phrase);
    }
  }
  
  // ── STEP 4: Check single positive keywords (lower weight, but skip if negation context) ──
  const positiveKeywords = [
    'interested', 'admission', 'visiting', 'coming', 'enrolled',
    'good', 'positive', 'excited', 'happy', 'agree', 'agreed',
    'joined', 'nice', 'polite', 'active', 'great', 'awesome', 'excellent',
    'satisfied', 'willing', 'recommend', 'perfect', 'cooperative',
    'enthusiastic', 'motivated', 'eager', 'curious', 'hopeful',
    'thankful', 'grateful', 'appreciated', 'confirmed', 'scheduled',
    'soon', 'tomorrow', 'yes', 'okay', 'sure', 'definitely', 'absolutely',
    'callback requested', 'call back', 'follow up', 'followup requested'
  ];
  
  const negativeKeywords = [
    'busy', 'postponed', 'later', 'not now', 'maybe',
    'confused', 'undecided', 'unsure', 'hesitant',
    'disappointed', 'dissatisfied', 'unhappy'
  ];
  
  // Check negation context — if the word appears near "not", "no", "don't", "won't", skip it
  const negationWords = ['not', 'no', 'don\'t', 'doesn\'t', 'won\'t', 'can\'t', 'never', 'neither', 'nor'];
  
  for (const keyword of positiveKeywords) {
    if (val.includes(keyword)) {
      // Check if this keyword is negated by a nearby negation word
      const idx = val.indexOf(keyword);
      const prefix = val.substring(Math.max(0, idx - 15), idx);
      const isNegated = negationWords.some(nw => prefix.includes(nw));
      
      if (!isNegated) {
        positiveScore += 1.0;
      } else {
        negativeScore += 1.5; // Negated positive = negative
      }
    }
  }
  
  for (const keyword of negativeKeywords) {
    if (val.includes(keyword)) {
      negativeScore += 1.0;
    }
  }
  
  // ── STEP 5: Bonus signals ──
  if (val.includes('thank')) positiveScore += 1.0;
  if (val.includes('please')) positiveScore += 0.5;
  if (val.includes('sorry')) negativeScore += 0.5;
  if (val.includes('!')) positiveScore += 0.3; // enthusiasm
  
  // Call status context boosts
  if (val.includes('call received') || val.includes('answered')) positiveScore += 0.5;
  if (val.includes('call not received') || val.includes('no pickup')) negativeScore += 0.5;
  
  // ── STEP 6: Final decision with threshold ──
  const diff = positiveScore - negativeScore;
  if (diff > 1.0) return 'positive';
  if (diff < -1.0) return 'negative';
  return 'neutral';
}

// AI Sentiment backfill for historical logs
async function backfillCallSentiment() {
  try {
    const callsWithoutSentiment = await prisma.callCenterCall.findMany({
      where: { sentimentLabel: null }
    });
    console.log(`[AI Sentiment Backfill] Found ${callsWithoutSentiment.length} calls needing sentiment calculation.`);
    if (callsWithoutSentiment.length > 0) {
      let positiveCount = 0;
      let neutralCount = 0;
      let negativeCount = 0;
      
      for (const call of callsWithoutSentiment) {
        const sentiment = analyzeSentiment(call.callRemarks);
        const score = sentiment === 'positive' ? 85 : sentiment === 'negative' ? 20 : 50;
        await prisma.callCenterCall.update({
          where: { id: call.id },
          data: {
            sentimentLabel: sentiment,
            sentimentScore: score
          }
        });
        if (sentiment === 'positive') positiveCount++;
        else if (sentiment === 'negative') negativeCount++;
        else neutralCount++;
      }
      console.log(`[AI Sentiment Backfill] Completed. Positive: ${positiveCount}, Neutral: ${neutralCount}, Negative: ${negativeCount}`);
    }
  } catch (err) {
    console.error("[AI Sentiment Backfill] Error running backfill:", err);
  }
}

app.post("/api/students/:id/calls", authenticateToken, async (req, res) => {
  console.log("POST /api/students/:id/calls called with id:", req.params.id);
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
    });
    if (!student) return res.status(404).json({ error: "Student not found" });
    if (isCallCenterRole(req) && !isRole(req, "call center supervisor") && student.assignedCallCenter !== req.user.fullName) {
      return res.status(403).json({ error: "Access denied" });
    }

    const textForAnalysis = req.body.callRemarks || '';
    const sentiment = req.body.sentimentLabel || analyzeSentiment(textForAnalysis);
    const score = req.body.sentimentScore 
      ? parseInt(req.body.sentimentScore) 
      : (sentiment === 'positive' ? 85 : sentiment === 'negative' ? 20 : 50);

    const call = await prisma.callCenterCall.create({
      data: {
        studentNumber: student.studentNumber,
        callCenterName: req.user.fullName,
        agentName: req.user.fullName,
        callStatus: req.body.callStatus,
        callRemarks: req.body.callRemarks,
        sentimentLabel: sentiment,
        sentimentScore: score,
        callTranscript: req.body.callTranscript || null,
      },
    });

    const timestamp = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true });
    const newNote = req.body.callRemarks ? `[${timestamp}] ${req.body.callRemarks}` : '';
    const updatedDetails = newNote
      ? (student.callCenterCallDetails ? `${newNote}\n${student.callCenterCallDetails}` : newNote)
      : student.callCenterCallDetails;

    // Determine if we need to update pipeline stage
    const currentStage = student.pipelineStage || 'New';
    const newStage = (currentStage === 'New') ? 'Contacted' : currentStage;

    const updateData = {
      callCenterCallDetails: updatedDetails,
      pipelineStage: newStage,
    };
    
    if (req.body.nextFollowUpDate !== undefined) {
      updateData.nextFollowUpDate = req.body.nextFollowUpDate ? new Date(req.body.nextFollowUpDate) : null;
    }
    if (req.body.zoneId) {
      updateData.zoneId = parseInt(req.body.zoneId);
    }

    await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: updateData,
    });

    await logActivity(req.user, req.ip, "CREATE", "Call Log", student.studentNumber, `Logged a call: ${req.body.callStatus}`);

    res.status(201).json(call);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Stats Route for Dashboard
app.use("/api/dashboard", (req, res, next) => {
  console.log(`[DashboardAPI] ${req.method} ${req.url}`);
  next();
});

app.get("/api/dashboard/stats", authenticateToken, async (req, res) => {
  try {
    const baseWhere =
      isAgentRole(req)
        ? { OR: [{ agentSourceDetails: req.user.fullName }, { councelorName: req.user.fullName }] }
        : hasPermission(req, 'view_assigned_students')
          ? isCallCenterRole(req)
            ? { assignedCallCenter: req.user.fullName }
            : { councelorName: req.user.fullName }
          : {};

    const agentWhere = { ...baseWhere, isDeleted: false };

    // Base role helpers
    const isGlobalRole = isAdminRole(req) || isCounselorRole(req);
    const followUpWhere = isGlobalRole ? { isDeleted: false } : agentWhere;

    // Date boundaries
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrowEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
    const dayOfWeek = now.getDay();
    const thisWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
    const thisWeekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 7);
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const studentRelatedWhere = (baseWhere) => {
      if (!baseWhere || Object.keys(baseWhere).length === 0) return {};
      return { student: baseWhere };
    };

    // Run all count and group queries in parallel
    const [
      totalStudents,
      totalVisits,
      totalCalls,
      visitedStudents,
      scheduledVisits,
      completedVisits,
      cancelledVisits,
      physicalVisits,
      callVisits,
      messageVisits,
      greenZone,
      yellowZone,
      redZone,
      admittedCount,
      zoneData,
      programData,
      sourceData,
      programZoneData,
      programAdmittedData,
      visitingToday,
      followUpToday,
      visitingTomorrow,
      thisWeek,
      visitedTodayTIC,
      visitedTodayTCMIT,
      visitedTodaySOBM,
      websiteLeadsToday,
      totalVisitedTIC,
      totalVisitedTCMIT,
      totalVisitedSOBM,
      totalWebleads,
      totalFacebookLeads,
      positiveSentiment,
      neutralSentiment,
      negativeSentiment,
      hotHandoffsToday,
      allZones,
      allPrograms,
      visitedThisWeekTIC,
      visitedThisWeekTCMIT,
      visitedThisWeekSOBM,
      visitedThisMonthTIC,
      visitedThisMonthTCMIT,
      visitedThisMonthSOBM,
      websiteLeadsThisWeek,
      websiteLeadsThisMonth,
      facebookLeadsToday,
      facebookLeadsThisWeek,
      facebookLeadsThisMonth,
      botHandledCount,
      botUnhandledCount
    ] = await Promise.all([
      prisma.student.count({ where: agentWhere }),
      prisma.studentVisit.count({ where: studentRelatedWhere(agentWhere) }),
      prisma.callCenterCall.count({ where: studentRelatedWhere(agentWhere) }),
      prisma.student.count({
        where: {
          AND: [
            agentWhere,
            { visits: { some: {} } },
          ],
        },
      }),
      prisma.studentVisit.count({
        where: { ...studentRelatedWhere(agentWhere), visitStatus: "Scheduled" }
      }),
      prisma.studentVisit.count({
        where: { ...studentRelatedWhere(agentWhere), visitStatus: "Completed" }
      }),
      prisma.studentVisit.count({
        where: { ...studentRelatedWhere(agentWhere), visitStatus: "Cancelled" }
      }),
      prisma.studentVisit.count({
        where: { ...studentRelatedWhere(agentWhere), contactMethod: "Physical Visit" }
      }),
      prisma.studentVisit.count({
        where: { ...studentRelatedWhere(agentWhere), contactMethod: "Call" }
      }),
      prisma.studentVisit.count({
        where: { ...studentRelatedWhere(agentWhere), contactMethod: "Facebook" }
      }),
      prisma.student.count({ where: { AND: [agentWhere, { zone: { name: "Green" } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { zone: { name: "Yellow" } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { zone: { name: "Red" } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { zone: { name: "Admitted" } }] } }),
      prisma.student.groupBy({ by: ['zoneId'], _count: { studentNumber: true }, where: agentWhere }),
      prisma.student.groupBy({ by: ['studyProgramId'], _count: { studentNumber: true }, where: agentWhere }),
      prisma.student.groupBy({ by: ['source'], _count: { studentNumber: true }, where: agentWhere }),
      prisma.student.groupBy({ by: ['studyProgramId', 'zoneId'], _count: { studentNumber: true }, where: agentWhere }),
      prisma.student.groupBy({ by: ['studyProgramId'], _count: { studentNumber: true }, where: { ...agentWhere, zone: { name: "Admitted" } } }),
      prisma.student.count({ where: { ...followUpWhere, plannedVisitDate: { gte: todayStart } } }),
      prisma.student.count({ where: { ...followUpWhere, nextFollowUpDate: { gte: todayStart }, zone: { name: { not: "Admitted" } } } }),
      prisma.student.count({ where: { ...followUpWhere, plannedVisitDate: { gte: todayEnd, lt: tomorrowEnd } } }),
      prisma.student.count({ where: { ...followUpWhere, OR: [ { plannedVisitDate: { gte: thisWeekStart, lt: thisWeekEnd } }, { nextFollowUpDate: { gte: thisWeekStart, lt: thisWeekEnd }, zone: { name: { not: "Admitted" } } } ] } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: todayStart, lt: todayEnd }, visitLocation: 'TIC' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: todayStart, lt: todayEnd }, visitLocation: 'TCMIT' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: todayStart, lt: todayEnd }, visitLocation: 'SOBM' } }),
      prisma.student.count({ where: { AND: [agentWhere, { source: 'Website' }, { entryDate: { gte: todayStart, lt: todayEnd } }] } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitLocation: 'TIC' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitLocation: 'TCMIT' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitLocation: 'SOBM' } }),
      prisma.student.count({ where: { ...agentWhere, source: 'Website' } }),
      prisma.student.count({ where: { ...agentWhere, source: 'Facebook' } }),
      prisma.callCenterCall.count({ where: { ...studentRelatedWhere(agentWhere), sentimentLabel: "positive" } }),
      prisma.callCenterCall.count({ where: { ...studentRelatedWhere(agentWhere), sentimentLabel: "neutral" } }),
      prisma.callCenterCall.count({ where: { ...studentRelatedWhere(agentWhere), sentimentLabel: "negative" } }),
      prisma.student.count({ where: { ...agentWhere, assignedAt: { gte: todayStart } } }),
      prisma.zone.findMany(),
      prisma.studyProgram.findMany(),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: thisWeekStart, lt: thisWeekEnd }, visitLocation: 'TIC' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: thisWeekStart, lt: thisWeekEnd }, visitLocation: 'TCMIT' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: thisWeekStart, lt: thisWeekEnd }, visitLocation: 'SOBM' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: thisMonthStart, lt: thisMonthEnd }, visitLocation: 'TIC' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: thisMonthStart, lt: thisMonthEnd }, visitLocation: 'TCMIT' } }),
      prisma.studentVisit.count({ where: { ...studentRelatedWhere(followUpWhere), visitDate: { gte: thisMonthStart, lt: thisMonthEnd }, visitLocation: 'SOBM' } }),
      prisma.student.count({ where: { AND: [agentWhere, { source: 'Website' }, { entryDate: { gte: thisWeekStart, lt: thisWeekEnd } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { source: 'Website' }, { entryDate: { gte: thisMonthStart, lt: thisMonthEnd } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { source: 'Facebook' }, { entryDate: { gte: todayStart, lt: todayEnd } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { source: 'Facebook' }, { entryDate: { gte: thisWeekStart, lt: thisWeekEnd } }] } }),
      prisma.student.count({ where: { AND: [agentWhere, { source: 'Facebook' }, { entryDate: { gte: thisMonthStart, lt: thisMonthEnd } }] } }),
      prisma.chatConversation.count({ where: { botActive: true } }),
      prisma.chatConversation.count({ where: { botActive: false } })
    ]);

    // Data mappings
    const zoneMap = {};
    allZones.forEach(z => zoneMap[z.id] = (z.name || '').trim());
    const programMap = {};
    allPrograms.forEach(p => programMap[p.id] = (p.name || '').trim());

    const zoneDistribution = zoneData.map(z => ({ name: zoneMap[z.zoneId] || 'Unknown', count: z._count.studentNumber }));
    const programDistribution = programData.map(p => ({ name: programMap[p.studyProgramId] || 'Unknown', count: p._count.studentNumber }));
    const sourceDistribution = sourceData.map(s => ({ source: s.source || 'Unknown', count: s._count.studentNumber }));

    const progAdmittedMap = {};
    programAdmittedData.forEach(pa => progAdmittedMap[pa.studyProgramId] = pa._count.studentNumber);

    const programZoneDistribution = {};
    programZoneData.forEach(pz => {
      const progName = programMap[pz.studyProgramId] || 'Unknown Program';
      if (!programZoneDistribution[progName]) {
        programZoneDistribution[progName] = { zones: [], admitted: progAdmittedMap[pz.studyProgramId] || 0 };
      }
      programZoneDistribution[progName].zones.push({
        zone: zoneMap[pz.zoneId] || 'Unknown Zone',
        count: pz._count.studentNumber,
      });
    });

    const programZoneArray = Object.entries(programZoneDistribution).map(([program, data]) => ({
      program,
      zones: data.zones,
      admitted: data.admitted
    }));

    res.json({
      totalStudents,
      visitedStudents,
      totalVisits,
      totalCalls,
      scheduledVisits,
      completedVisits,
      cancelledVisits,
      physicalVisits,
      callVisits,
      messageVisits,
      greenZone,
      yellowZone,
      redZone,
      admittedCount,
      zoneDistribution,
      programDistribution,
      sourceDistribution,
      programZoneDistribution: programZoneArray,
      visitingToday,
      followUpToday,
      visitingTomorrow,
      thisWeek,
      visitedTodayTIC,
      visitedTodayTCMIT,
      visitedTodaySOBM,
      totalVisitedTIC,
      totalVisitedTCMIT,
      totalVisitedSOBM,
      totalWebleads,
      totalFacebookLeads,
      hotHandoffsToday,
      visitedThisWeekTIC,
      visitedThisWeekTCMIT,
      visitedThisWeekSOBM,
      visitedThisMonthTIC,
      visitedThisMonthTCMIT,
      visitedThisMonthSOBM,
      websiteLeadsToday,
      websiteLeadsThisWeek,
      websiteLeadsThisMonth,
      facebookLeadsToday,
      facebookLeadsThisWeek,
      facebookLeadsThisMonth,
      botHandledCount,
      botUnhandledCount,
      sentiment: {
        positive: positiveSentiment,
        neutral: neutralSentiment,
        negative: negativeSentiment,
        total: positiveSentiment + neutralSentiment + negativeSentiment
      }
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// ==========================================
// PHASE 3: Conversion Analytics API
// ==========================================
app.get("/api/dashboard/conversion-rates", authenticateToken, async (req, res) => {
  try {
    const totalLeads = await prisma.student.count({ where: { isDeleted: false } });
    const contacted = await prisma.student.count({
      where: {
        isDeleted: false,
        calls: { some: {} }
      }
    });
    
    // Interested = Yellow or Green
    const interested = await prisma.student.count({
      where: {
        isDeleted: false,
        zone: { name: { in: ["Yellow", "Green"] } }
      }
    });

    const hotLeads = await prisma.student.count({
      where: {
        isDeleted: false,
        zone: { name: "Green" }
      }
    });

    const visitScheduled = await prisma.student.count({
      where: {
        isDeleted: false,
        pipelineStage: "VisitScheduled"
      }
    });

    const admitted = await prisma.student.count({
      where: {
        isDeleted: false,
        isAdmitted: true
      }
    });

    res.json({
      funnel: [
        { stage: 'Total Leads', count: totalLeads },
        { stage: 'Contacted', count: contacted },
        { stage: 'Interested', count: interested },
        { stage: 'Hot (Counselor)', count: hotLeads },
        { stage: 'Visit Scheduled', count: visitScheduled },
        { stage: 'Admitted', count: admitted }
      ]
    });
  } catch (error) {
    console.error("Conversion API Error:", error);
    res.status(500).json({ error: "Failed to fetch conversion rates" });
  }
});

// Generate Reports
app.get("/api/reports/generate", authenticateToken, async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;

    // Validate role permissions here if needed. Currently allowing CallCenter, Admin, Counselor
    // Admin can see everything. Others might be restricted if needed, but for now we'll fetch full data
    // as per basic report requirements.

    let dateFilter = {};
    if (startDate && endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter = {
        entryDate: {
          gte: new Date(startDate),
          lte: end,
        }
      };
    }

    if (type === 'raw_dump') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        include: {
          studyProgram: true,
          zone: true,
          intake: true
        },
        orderBy: { entryDate: 'desc' }
      });

      const formatted = students.map(s => ({
        StudentNumber: s.studentNumber,
        FullName: s.fullName,
        Email: s.email,
        Phone: s.phoneNumber,
        EntryDate: s.entryDate.toISOString().split('T')[0],
        Program: s.studyProgram?.name || '-',
        Zone: s.zone?.name || '-',
        Intake: s.intake?.name || '-',
        Counselor: s.councelorName || '-',
        Source: s.source || '-',
        IsAdmitted: s.isAdmitted ? 'Yes' : 'No',
        Location: s.location || '-',
        AssignedCallCenter: s.assignedCallCenter || '-',
        Remarks: s.remarks || '-'
      }));
      return res.json(formatted);
    }

    else if (type === 'counselor_performance') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        select: {
          councelorName: true,
          isAdmitted: true,
        }
      });

      const performanceMap = {};
      students.forEach(s => {
        const cName = s.councelorName || 'Unassigned';
        if (!performanceMap[cName]) {
          performanceMap[cName] = { Counselor: cName, TotalLeads: 0, Admitted: 0 };
        }
        performanceMap[cName].TotalLeads++;
        if (s.isAdmitted) performanceMap[cName].Admitted++;
      });

      const results = Object.values(performanceMap).map(p => ({
        ...p,
        ConversionRate: p.TotalLeads > 0 ? ((p.Admitted / p.TotalLeads) * 100).toFixed(1) + '%' : '0%'
      }));
      return res.json(results);
    }

    else if (type === 'source_distribution') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        select: { source: true }
      });

      const sourceMap = {};
      students.forEach(s => {
        const src = s.source || 'Unknown';
        if (!sourceMap[src]) sourceMap[src] = 0;
        sourceMap[src]++;
      });

      const results = Object.keys(sourceMap).map(src => ({
        Source: src,
        TotalLeads: sourceMap[src]
      })).sort((a, b) => b.TotalLeads - a.TotalLeads);

      return res.json(results);
    }

    else if (type === 'program_distribution') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        include: { studyProgram: true }
      });

      const programMap = {};
      students.forEach(s => {
        const prog = s.studyProgram?.name || 'Unknown';
        if (!programMap[prog]) programMap[prog] = 0;
        programMap[prog]++;
      });

      const results = Object.keys(programMap).map(prog => ({
        Program: prog,
        TotalLeads: programMap[prog]
      })).sort((a, b) => b.TotalLeads - a.TotalLeads);

      return res.json(results);
    }

    else if (type === 'college_distribution') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        select: { location: true }
      });

      const locMap = {};
      students.forEach(s => {
        const loc = s.location || 'Unknown';
        if (!locMap[loc]) locMap[loc] = 0;
        locMap[loc]++;
      });

      const results = Object.keys(locMap).map(loc => ({
        College: loc,
        TotalLeads: locMap[loc]
      })).sort((a, b) => b.TotalLeads - a.TotalLeads);

      return res.json(results);
    }

    else if (type === 'zone_distribution') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        include: { zone: true }
      });

      const zoneMap = {};
      students.forEach(s => {
        const zName = s.zone?.name || 'Unknown';
        if (!zoneMap[zName]) zoneMap[zName] = 0;
        zoneMap[zName]++;
      });

      const results = Object.keys(zoneMap).map(z => ({
        Zone: z,
        TotalLeads: zoneMap[z]
      })).sort((a, b) => b.TotalLeads - a.TotalLeads);

      return res.json(results);
    }

    else if (type === 'program_zone_matrix') {
      const students = await prisma.student.findMany({
        where: dateFilter,
        include: { studyProgram: true, zone: true }
      });

      const matrixMap = {};
      students.forEach(s => {
        const prog = s.studyProgram?.name || 'Unknown';
        const zName = s.zone?.name || 'Unknown';

        if (!matrixMap[prog]) {
          matrixMap[prog] = { Program: prog, Red: 0, Yellow: 0, Green: 0, Admitted: 0, Unknown: 0, Total: 0 };
        }

        if (zName === 'Red') matrixMap[prog].Red++;
        else if (zName === 'Yellow') matrixMap[prog].Yellow++;
        else if (zName === 'Green') matrixMap[prog].Green++;
        else if (zName === 'Admitted') matrixMap[prog].Admitted++;
        else matrixMap[prog].Unknown++;

        matrixMap[prog].Total++;
      });

      const results = Object.values(matrixMap).sort((a, b) => b.Total - a.Total);
      return res.json(results);
    }

    else if (type === 'sentiment_analysis') {
      const callWhere = { sentimentLabel: { not: null } };
      if (startDate || endDate) {
        callWhere.callDate = {};
        if (startDate) callWhere.callDate.gte = new Date(startDate);
        if (endDate) callWhere.callDate.lte = new Date(new Date(endDate).setHours(23, 59, 59));
      }

      const logs = await prisma.callCenterCall.findMany({
        where: callWhere,
        include: { student: { select: { fullName: true, phoneNumber: true } } },
        orderBy: { callDate: "desc" }
      });

      const formatted = logs.map(l => ({
        CallDate: l.callDate.toISOString().split('T')[0],
        Student: l.student?.fullName || 'Unknown',
        Phone: l.student?.phoneNumber || '-',
        Agent: l.agentName || '-',
        Sentiment: l.sentimentLabel || 'neutral',
        Score: l.sentimentScore || 0,
        Remarks: l.callRemarks || '-',
        Transcript: l.callTranscript || '-'
      }));
      return res.json(formatted);
    }

    else if (type === 'agent_sentiment_summary') {
      const callWhere = { sentimentLabel: { not: null } };
      if (startDate || endDate) {
        callWhere.callDate = {};
        if (startDate) callWhere.callDate.gte = new Date(startDate);
        if (endDate) callWhere.callDate.lte = new Date(new Date(endDate).setHours(23, 59, 59));
      }

      const logs = await prisma.callCenterCall.findMany({
        where: callWhere,
        select: {
          agentName: true,
          sentimentLabel: true,
          sentimentScore: true
        }
      });

      const agentMap = {};
      logs.forEach(l => {
        const agent = l.agentName || 'Unassigned';
        if (!agentMap[agent]) {
          agentMap[agent] = { Agent: agent, TotalCalls: 0, Positive: 0, Neutral: 0, Negative: 0, TotalScore: 0 };
        }
        agentMap[agent].TotalCalls++;
        if (l.sentimentLabel === 'positive') agentMap[agent].Positive++;
        else if (l.sentimentLabel === 'neutral') agentMap[agent].Neutral++;
        else if (l.sentimentLabel === 'negative') agentMap[agent].Negative++;
        agentMap[agent].TotalScore += (l.sentimentScore || 50);
      });

      const results = Object.values(agentMap).map(a => ({
        Agent: a.Agent,
        TotalCalls: a.TotalCalls,
        PositiveCount: a.Positive,
        NeutralCount: a.Neutral,
        NegativeCount: a.Negative,
        PositiveRate: a.TotalCalls > 0 ? ((a.Positive / a.TotalCalls) * 100).toFixed(1) + '%' : '0%',
        AvgSentimentScore: a.TotalCalls > 0 ? Math.round(a.TotalScore / a.TotalCalls) : 0
      })).sort((a, b) => b.TotalCalls - a.TotalCalls);

      return res.json(results);
    }

    else if (type === 'system_logs') {
      const logsWhere = {};
      if (startDate || endDate) {
        logsWhere.createdAt = {};
        if (startDate) logsWhere.createdAt.gte = new Date(startDate);
        if (endDate) logsWhere.createdAt.lte = new Date(new Date(endDate).setHours(23, 59, 59));
      }

      const logs = await prisma.activityLog.findMany({
        where: logsWhere,
        orderBy: { createdAt: 'desc' }
      });

      const formatted = logs.map(l => ({
        Date: new Date(l.createdAt).toLocaleString(),
        User: l.userName || 'System',
        Action: l.action,
        Entity: l.entity,
        EntityId: l.entityId || '-',
        Details: l.details || '-',
        IP: l.ipAddress || '-'
      }));

      return res.json(formatted);
    }

    else {
      return res.status(400).json({ error: 'Invalid report type specified.' });
    }

  } catch (error) {
    console.error("Report generation error:", error);
    res.status(500).json({ error: "Failed to generate report" });
  }
});

// Comprehensive EOD Report (Volume, AI Sentiment, Visitors, Lookaheads)
app.get("/api/reports/eod-report", authenticateToken, async (req, res) => {
  const userRole = req.user.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const hasReportPerm = Array.isArray(req.user.permissions) && (req.user.permissions.includes('menu_daily_report') || req.user.permissions.includes('menu_report'));
  if (!isAdmin && !hasReportPerm) {
    return res.status(403).json({ error: "Access Denied: You do not have permission to view this report" });
  }

  try {
    const requestedDateStr = req.query.date;
    const today = requestedDateStr ? new Date(requestedDateStr) : new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const callsToday = await prisma.callCenterCall.findMany({
      where: { callDate: { gte: today, lt: tomorrow } },
    });

    const uniqueLeads = new Set();
    let firstTimeCalls = 0;
    let repeatCalls = 0;
    let receivedCalls = 0;
    let notReceivedCalls = 0;

    const agentStats = {};
    const sentimentStats = { positive: 0, neutral: 0, negative: 0 };

    const uniqueStudentNumbers = [...new Set(callsToday.map(c => c.studentNumber))];
    
    const previousCallRecords = await prisma.callCenterCall.findMany({
      where: {
        studentNumber: { in: uniqueStudentNumbers },
        callDate: { lt: today }
      },
      select: { studentNumber: true }
    });
    
    const prevCountMap = {};
    previousCallRecords.forEach(c => prevCountMap[c.studentNumber] = (prevCountMap[c.studentNumber] || 0) + 1);

    for (const call of callsToday) {
      uniqueLeads.add(call.studentNumber);

      const isReceived = call.callStatus && !['call not received', 'no answer', 'busy'].includes(call.callStatus.trim().toLowerCase());
      if (isReceived) receivedCalls++;
      else notReceivedCalls++;

      const agent = call.agentName || 'Unknown';
      if (!agentStats[agent]) agentStats[agent] = { agent, totalCalls: 0, connectedCalls: 0, visitsBooked: 0 };
      agentStats[agent].totalCalls++;
      if (isReceived) agentStats[agent].connectedCalls++;

      if (call.sentimentLabel) {
        sentimentStats[call.sentimentLabel.toLowerCase()] = (sentimentStats[call.sentimentLabel.toLowerCase()] || 0) + 1;
      }

      if (!prevCountMap[call.studentNumber]) firstTimeCalls++;
      else repeatCalls++;
    }

    const visitsToday = await prisma.studentVisit.findMany({
      where: { visitDate: { gte: today, lt: tomorrow } }
    });
    const visitLocations = { TIC: 0, TCMIT: 0, SOBM: 0, Other: 0 };
    visitsToday.forEach(v => {
      const loc = v.visitLocation || 'Other';
      if (visitLocations[loc] !== undefined) visitLocations[loc]++;
      else visitLocations.Other++;
      
      const agent = v.addedBy;
      if (agent && agentStats[agent]) agentStats[agent].visitsBooked++;
    });

    const leadsToday = await prisma.student.findMany({
      where: { entryDate: { gte: today, lt: tomorrow } },
      select: { source: true }
    });
    const sourceBreakdown = {};
    leadsToday.forEach(l => {
      const src = l.source || 'Unknown';
      sourceBreakdown[src] = (sourceBreakdown[src] || 0) + 1;
    });

    const followUpsLookahead = await prisma.student.findMany({
      where: {
        nextFollowUpDate: { gte: today, lt: nextWeek },
        isDeleted: false
      },
      select: { studentNumber: true, fullName: true, phoneNumber: true, nextFollowUpDate: true, assignedCallCenter: true, councelorName: true },
      orderBy: { nextFollowUpDate: 'asc' }
    });

    const visitsLookahead = await prisma.student.findMany({
      where: {
        plannedVisitDate: { gte: today, lt: nextWeek },
        isDeleted: false
      },
      select: { studentNumber: true, fullName: true, phoneNumber: true, plannedVisitDate: true, assignedCallCenter: true, councelorName: true },
      orderBy: { plannedVisitDate: 'asc' }
    });

    const report = {
      date: today.toISOString().split('T')[0],
      volume: {
        totalCalls: callsToday.length,
        uniqueLeads: uniqueLeads.size,
        receivedCalls,
        notReceivedCalls,
        firstTimeCalls,
        repeatCalls,
        connectionRate: callsToday.length > 0 ? ((receivedCalls / callsToday.length) * 100).toFixed(1) : 0
      },
      agentLeaderboard: Object.values(agentStats).sort((a,b) => b.totalCalls - a.totalCalls),
      sentimentStats,
      visitorsToday: visitLocations,
      leadsCapturedToday: sourceBreakdown,
      lookahead: {
        followUps: followUpsLookahead,
        visits: visitsLookahead
      }
    };
    
    res.json(report);
  } catch (error) {
    console.error("EOD Report generation error:", error);
    res.status(500).json({ error: "Failed to generate EOD report" });
  }
});

// Manually trigger EOD Report Email
app.post("/api/reports/eod-report/send", authenticateToken, async (req, res) => {
  const userRole = req.user.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const hasReportPerm = Array.isArray(req.user.permissions) && (req.user.permissions.includes('menu_daily_report') || req.user.permissions.includes('menu_report'));
  if (!isAdmin && !hasReportPerm) {
    return res.status(403).json({ error: "Access Denied: You do not have permission to trigger this email" });
  }

  try {
    const requestedDateStr = req.body.date;
    const today = requestedDateStr ? new Date(requestedDateStr) : new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const admins = await prisma.user.findMany({
      where: { role: 'admin', isActive: true },
      select: { email: true }
    });
    const adminEmails = admins.map(a => a.email).filter(e => e);
    if (adminEmails.length === 0) {
      return res.status(400).json({ error: "No active admins found to send report to." });
    }

    const callsToday = await prisma.callCenterCall.findMany({
      where: { callDate: { gte: today, lt: tomorrow } },
    });

    let receivedCalls = 0;
    const agentStats = {};
    const sentimentStats = { positive: 0, neutral: 0, negative: 0 };
    for (const call of callsToday) {
      const isReceived = call.callStatus && !['call not received', 'no answer', 'busy'].includes(call.callStatus.trim().toLowerCase());
      if (isReceived) receivedCalls++;
      const agent = call.agentName || 'Unknown';
      if (!agentStats[agent]) agentStats[agent] = { agent, totalCalls: 0, connectedCalls: 0 };
      agentStats[agent].totalCalls++;
      if (isReceived) agentStats[agent].connectedCalls++;
      if (call.sentimentLabel) {
        sentimentStats[call.sentimentLabel.toLowerCase()] = (sentimentStats[call.sentimentLabel.toLowerCase()] || 0) + 1;
      }
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4f46e5;">Daily Call Center Report</h2>
        <p><strong>Date:</strong> ${today.toDateString()}</p>
        
        <h3>Volume & Connectivity</h3>
        <ul>
          <li><strong>Total Calls Dialed:</strong> ${callsToday.length}</li>
          <li><strong>Connected Calls:</strong> ${receivedCalls}</li>
          <li><strong>Connection Rate:</strong> ${callsToday.length > 0 ? ((receivedCalls/callsToday.length)*100).toFixed(1) : 0}%</li>
        </ul>

        <h3>Caller Leaderboard</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
          <tr style="background: #f3f4f6;"><th>Caller</th><th>Total</th><th>Connected</th></tr>
          ${Object.values(agentStats).sort((a,b)=>b.totalCalls-a.totalCalls).map(a => 
            `<tr><td>${a.agent}</td><td>${a.totalCalls}</td><td>${a.connectedCalls}</td></tr>`
          ).join('')}
        </table>

        <h3>AI Sentiment Analysis</h3>
        <ul>
          <li style="color: green;">Positive: ${sentimentStats.positive}</li>
          <li style="color: gray;">Neutral: ${sentimentStats.neutral}</li>
          <li style="color: red;">Negative: ${sentimentStats.negative}</li>
        </ul>
        
        <p style="font-size: 12px; color: #6b7280; margin-top: 20px;">
          For comprehensive details including visit logs and lookahead lists, please log in to the Dashboard.
        </p>
      </div>
    `;

    await sendEmail(adminEmails.join(','), `EOD Call Center Report - ${today.toDateString()}`, html);
    res.json({ message: `Report sent to ${adminEmails.length} admins.` });
  } catch (error) {
    console.error("Failed to trigger EOD email:", error);
    res.status(500).json({ error: "Failed to send report" });
  }
});

// Call Center Summary
// Summary endpoints follow below...
app.get("/api/dashboard/callcenter-summary", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let dateFilter = {};
    if (startDate && endDate) {
      // Create a date covering the whole end day
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter = {
        entryDate: {
          gte: new Date(startDate),
          lte: end,
        }
      };
    }

    // Get all callcenters who have assigned students
    const students = await prisma.student.findMany({
      where: {
        assignedCallCenter: { not: null, not: "" },
        ...dateFilter
      },
      include: {
        zone: true,
        calls: true,
        visits: true
      }
    });

    const summaryMap = {};
    students.forEach(student => {
      const ccName = student.assignedCallCenter;
      if (!summaryMap[ccName]) {
        summaryMap[ccName] = {
          name: ccName,
          totalAssigned: 0,
          totalCalls: 0,
          callsReceived: 0,
          callsNotReceived: 0,
          remainingCalls: 0,
          greenZone: 0,
          yellowZone: 0,
          redZone: 0,
          visited: 0,
          visiting: 0,
          studentsWithCalls: 0
        };
      }
      const sinfo = summaryMap[ccName];
      sinfo.totalAssigned++;

      const stCalls = student.calls || [];
      if (stCalls.length > 0) {
        sinfo.studentsWithCalls++;
        sinfo.totalCalls++; // Counting unique students called

        let hasReceived = false;
        let hasMissed = false;

        stCalls.forEach(c => {
          const status = (c.callStatus || "").toLowerCase();
          if (status.includes("received") || status === "contacted" || status === "completed" || status === "follow-up") {
            hasReceived = true;
          } else if (status.includes("not received") || status === "no answer" || status === "busy" || status === "switched off") {
            hasMissed = true;
          }
        });

        if (hasReceived) {
          sinfo.callsReceived++;
        } else if (hasMissed) {
          sinfo.callsNotReceived++;
        }
      }

      if (student.zone?.name === "Green") sinfo.greenZone++;
      if (student.zone?.name === "Yellow") sinfo.yellowZone++;
      if (student.zone?.name === "Red") sinfo.redZone++;

      const hasCompleted = (student.visits || []).some(v => v.visitStatus === "Completed") || student.numberOfCollegeVisits > 0;
      const hasScheduled = (student.visits || []).some(v => v.visitStatus === "Scheduled");

      if (hasCompleted) sinfo.visited++;
      if (hasScheduled && !hasCompleted) sinfo.visiting++;
    });

    const callCenterUsers = await prisma.user.findMany({
      where: { role: { in: ["Call Center", "CallCenter", "Call Center Supervisor"] }, isActive: true },
      select: { fullName: true }
    });
    const validNames = callCenterUsers.map(u => u.fullName);

    const result = Object.values(summaryMap)
      .filter(s => validNames.includes(s.name))
      .map(s => {
        s.remainingCalls = s.totalAssigned - s.studentsWithCalls;
        return s;
      });

    res.json(result);
  } catch (err) {
    console.error("Call center summary error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Level Summary (Segregate leads by Level)
app.get("/api/dashboard/level-summary", authenticateToken, async (req, res) => {
  try {
    const levels = await prisma.level.findMany({
      include: {
        programs: {
          include: {
            _count: {
              select: { students: { where: { isDeleted: false } } }
            }
          }
        }
      }
    });

    const summary = levels.map(level => {
      let studentCount = 0;
      level.programs.forEach(program => {
        studentCount += program._count.students;
      });
      return {
        id: level.id,
        name: level.name,
        count: studentCount
      };
    });

    res.json(summary);
  } catch (err) {
    console.error("Level summary error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Agent Summary
app.get("/api/dashboard/agent-summary", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let dateFilter = {};
    if (startDate && endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter = {
        entryDate: {
          gte: new Date(startDate),
          lte: end,
        }
      };
    }

    const students = await prisma.student.findMany({
      where: {
        agentSourceDetails: { not: null, not: "" },
        isDeleted: false,
        ...dateFilter
      },
      include: {
        zone: true,
        studyProgram: true,
        visits: true
      }
    });

    console.log(`[AgentSummary] Found ${students.length} students with agent details.`);

    const summaryMap = {};
    students.forEach(student => {
      const agentName = student.agentSourceDetails?.trim();
      if (!agentName) return;

      if (!summaryMap[agentName]) {
        summaryMap[agentName] = {
          name: agentName,
          totalReferrals: 0,
          greenZone: 0,
          yellowZone: 0,
          redZone: 0,
          collegeVisited: 0,
          upcomingVisits: 0,
          admittedCount: 0,
          programs: {}
        };
      }
      const sinfo = summaryMap[agentName];
      sinfo.totalReferrals++;

      const isGreen = student.zone?.name === "Green";
      const isYellow = student.zone?.name === "Yellow";
      const isRed = student.zone?.name === "Red";
      const isAdmitted = !!student.isAdmitted;

      // Check for visits
      const visits = student.visits || [];
      const hasCompleted = visits.some(v => v.visitStatus === "Completed") || student.numberOfCollegeVisits > 0;
      const hasScheduled = visits.some(v => v.visitStatus === "Scheduled");

      if (isGreen) sinfo.greenZone++;
      if (isYellow) sinfo.yellowZone++;
      if (isRed) sinfo.redZone++;
      if (hasCompleted) sinfo.collegeVisited++;
      if (hasScheduled && !hasCompleted) sinfo.upcomingVisits++;
      if (isAdmitted) sinfo.admittedCount++;

      const progName = student.studyProgram?.name || "Unknown";
      if (!sinfo.programs[progName]) {
        sinfo.programs[progName] = {
          totalReferrals: 0,
          greenZone: 0, yellowZone: 0, redZone: 0,
          collegeVisited: 0, upcomingVisits: 0, admittedCount: 0
        };
      }

      const pinfo = sinfo.programs[progName];
      pinfo.totalReferrals++;
      if (isGreen) pinfo.greenZone++;
      if (isYellow) pinfo.yellowZone++;
      if (isRed) pinfo.redZone++;
      if (hasCompleted) pinfo.collegeVisited++;
      if (hasScheduled && !hasCompleted) pinfo.upcomingVisits++;
      if (isAdmitted) pinfo.admittedCount++;
    });

    const result = Object.values(summaryMap);
    res.json(result);
  } catch (err) {
    console.error("Agent summary error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Counselor Summary
app.get("/api/dashboard/counselor-summary", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let dateFilter = {};
    if (startDate && endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter = {
        entryDate: {
          gte: new Date(startDate),
          lte: end,
        }
      };
    }

    const students = await prisma.student.findMany({
      where: {
        councelorName: { not: null, not: "" },
        ...dateFilter
      },
      include: {
        zone: true,
        studyProgram: true,
        visits: true
      }
    });

    const summaryMap = {};
    students.forEach(student => {
      const counselorName = student.councelorName;
      if (!summaryMap[counselorName]) {
        summaryMap[counselorName] = {
          name: counselorName,
          totalStudents: 0,
          greenZone: 0,
          yellowZone: 0,
          redZone: 0,
          visited: 0,
          visiting: 0,
          admitted: 0,
          programs: {}
        };
      }
      const sinfo = summaryMap[counselorName];
      sinfo.totalStudents++;

      const isGreen = student.zone?.name === "Green";
      const isYellow = student.zone?.name === "Yellow";
      const isRed = student.zone?.name === "Red";
      const isAdmitted = !!student.isAdmitted;

      const visits = student.visits || [];
      const hasCompleted = visits.some(v => v.visitStatus === "Completed") || student.numberOfCollegeVisits > 0;
      const hasScheduled = visits.some(v => v.visitStatus === "Scheduled");

      if (isGreen) sinfo.greenZone++;
      if (isYellow) sinfo.yellowZone++;
      if (isRed) sinfo.redZone++;
      if (isAdmitted) sinfo.admitted++;
      if (hasCompleted) sinfo.visited++;
      if (hasScheduled && !hasCompleted) sinfo.visiting++;

      const progName = student.studyProgram?.name || "Unknown";
      if (!sinfo.programs[progName]) {
        sinfo.programs[progName] = {
          totalStudents: 0,
          greenZone: 0, yellowZone: 0, redZone: 0,
          visited: 0, visiting: 0, admitted: 0
        };
      }

      const pinfo = sinfo.programs[progName];
      pinfo.totalStudents++;
      if (isGreen) pinfo.greenZone++;
      if (isYellow) pinfo.yellowZone++;
      if (isRed) pinfo.redZone++;
      if (hasCompleted) pinfo.visited++;
      if (hasScheduled && !hasCompleted) pinfo.visiting++;
      if (isAdmitted) pinfo.admitted++;
    });

    res.json(Object.values(summaryMap));
  } catch (err) {
    console.error("Counselor summary error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get visits stats
app.get("/api/dashboard/visits", authenticateToken, async (req, res) => {
  try {
    const scheduledVisits = await prisma.studentVisit.count({
      where: { visitStatus: "Scheduled" },
    });
    const completedVisits = await prisma.studentVisit.count({
      where: { visitStatus: "Completed" },
    });
    const cancelledVisits = await prisma.studentVisit.count({
      where: { visitStatus: "Cancelled" },
    });

    res.json({
      scheduledVisits,
      completedVisits,
      cancelledVisits,
    });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Add a new visit
app.post("/api/visits", authenticateToken, async (req, res) => {
  console.log("POST /api/visits called with body:", req.body);
  try {
    const {
      studentNumber,
      visitDate,
      visitedWith,
      visitLocation,
      visitRemarks,
      visitStatus,
      contactMethod,
      feeDealt,
      zoneId,
      nextFollowUpDate,
      plannedVisitDate
    } = req.body;

    if (!studentNumber)
      return res.status(400).json({ error: "Student number is required" });
    if (req.body.nextFollowUpDate === undefined)
      return res.status(400).json({ error: "Next follow-up date is required to prevent lead leakage" });

    const sNum = parseInt(studentNumber);
    const vDate = visitDate ? new Date(visitDate) : new Date();

    // Removed double-entry prevention to allow multiple visit logs or updates on the same day


    // Create the visit
    const visit = await prisma.studentVisit.create({
      data: {
        studentNumber: sNum,
        visitDate: vDate,
        visitedWith,
        visitLocation,
        visitRemarks,
        visitStatus: visitStatus || "Scheduled",
        contactMethod,
        addedBy: req.user.fullName || req.user.username,
        feeDealt: feeDealt ? parseFloat(feeDealt) : null,
      },
    });

    // Update student details
    const studentUpdateData = {
      numberOfCollegeVisits: { increment: 1 }
    };

    if (zoneId) studentUpdateData.zoneId = parseInt(zoneId);
    if (nextFollowUpDate) studentUpdateData.nextFollowUpDate = new Date(nextFollowUpDate);
    if (plannedVisitDate) studentUpdateData.plannedVisitDate = new Date(plannedVisitDate);

    await prisma.student.update({
      where: { studentNumber: sNum },
      data: studentUpdateData,
    });

    res.json(visit);
  } catch (error) {
    console.error("Add visit error:", error);
    res.status(500).json({ error: "Failed to add visit" });
  }
});

// Update visit status
app.put("/api/visits/:id", authenticateToken, async (req, res) => {
  try {
    const visit = await prisma.studentVisit.update({
      where: { id: parseInt(req.params.id) },
      data: { visitStatus: req.body.visitStatus },
    });
    res.json(visit);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Search students by phone
app.get("/api/students/search", authenticateToken, async (req, res) => {
  try {
    let { phone } = req.query;
    if (!phone || typeof phone !== "string") return res.json([]);
    phone = phone.trim();
    if (!phone) return res.json([]);

    const whereClause = {
      OR: [
        { phoneNumber: { contains: phone } },
        { fullName: { contains: phone } }
      ]
    };

    const parsedId = parseInt(phone, 10);
    if (!isNaN(parsedId)) {
      whereClause.OR.push({ studentNumber: parsedId });
    }

    if (isCallCenterRole(req)) {
      if (isRole(req, "call center supervisor")) {
        const agents = await prisma.user.findMany({
          where: { role: { in: ["Call Center", "CallCenter", "Call Center Supervisor"] } },
          select: { fullName: true }
        });
        const agentNames = agents.map(a => a.fullName);
        whereClause.assignedCallCenter = { in: agentNames };
      } else {
        whereClause.assignedCallCenter = req.user.fullName;
      }
    }

    if (isAgentRole(req)) {
      whereClause.source = "Agent";
      whereClause.agentSourceDetails = req.user.fullName;
    } else if (hasPermission(req, 'view_assigned_students')) {
      if (isCallCenterRole(req)) {
        whereClause.assignedCallCenter = req.user.fullName;
      } else {
        whereClause.councelorName = req.user.fullName;
      }
    }

    const students = await prisma.student.findMany({
      where: whereClause,
      include: { studyProgram: true, zone: true, intake: true },
      take: 10, // limit results
    });
    res.json(students);
  } catch (error) {
    console.error("Search students error:", error);
    res.status(500).json({ error: "Server error", details: error.message });
  }
});

// Create a student
app.post("/api/students", authenticateToken, async (req, res) => {
  try {
    const isCounselorEntry =
      req.user.role === "Counselor" ||
      (req.body.councelorName && req.body.councelorName.trim() !== "");
    const student = await prisma.student.create({
      data: {
        fullName: req.body.fullName,
        email: req.body.email,
        phoneNumber: req.body.phoneNumber,
        councelorName: req.body.councelorName,
        feeDealt: parseFloat(req.body.feeDealt) || null,
        remarks: req.body.remarks,
        source: req.user.role === "Agent" ? "Agent" : req.body.source,
        agentSourceDetails: req.user.role === "Agent" ? req.user.fullName : req.body.agentSourceDetails,
        assignedCallCenter: req.body.assignedCallCenter,
        parentsName: req.body.parentsName,
        parentsNumber: req.body.parentsNumber,
        address: req.body.address,
        previousSchool: req.body.previousSchool,
        location: (req.user.role === "Agent" ? "Agent" : req.body.source) === "Website" ? "Website" : req.body.location,
        isAdmitted: req.body.isAdmitted || false,
        numberOfCollegeVisits: 0,
        studyProgramId: parseInt(req.body.studyProgramId) || 1,
        zoneId: parseInt(req.body.zoneId) || 1,
        intakeId: parseInt(req.body.intakeId) || 1,
        nextFollowUpDate: req.body.nextFollowUpDate ? new Date(req.body.nextFollowUpDate) : new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    res.json(student);
  } catch (err) {
    console.error("Error creating student:", err);
    if (err.code === "P2002") {
      const target = err.meta?.target || err.message;
      if (target.includes("email")) {
        return res.status(400).json({
          error: "Email already exists. Use a different email.",
          details: err.message,
        });
      }
      if (target.includes("phoneNumber")) {
        return res.status(400).json({
          error: "Phone number already exists. Use a different phone number.",
          details: err.message,
        });
      }
    }
    res
      .status(500)
      .json({ error: "Failed to create student", details: err.message });
  }
});
// Bulk Create Students
app.post("/api/students/bulk", authenticateToken, async (req, res) => {
  try {
    const { students } = req.body;
    if (!students || !Array.isArray(students)) {
      return res.status(400).json({ error: "Invalid data format. Expected an array of students." });
    }

    let successCount = 0;
    let skippedCount = 0;

    // Fetch all study programs to map names to IDs efficiently
    const allPrograms = await prisma.studyProgram.findMany();
    const programMap = {};
    allPrograms.forEach(p => {
      if (p.name) {
        programMap[p.name.toString().toLowerCase()] = p.id;
      }
    });

    for (const studentData of students) {
      // Validate compulsory fields
      if (!studentData.fullName || !studentData.phoneNumber) {
        skippedCount++;
        continue;
      }

      try {
        const isCounselorEntry =
          req.user.role === "Counselor" ||
          (studentData.councelorName && studentData.councelorName.trim() !== "");

        // Generate dummy email if missing
        let email = studentData.email;
        if (!email || String(email).trim() === '') {
          email = `temp-${studentData.phoneNumber}@lms.local`;
        }

        // Determine studyProgramId
        let finalStudyProgramId = 1; // Default
        if (studentData.interestedProgram) {
          const programName = String(studentData.interestedProgram).trim();
          if (programName !== "") {
            const programKey = programName.toLowerCase();

            if (programMap[programKey]) {
              finalStudyProgramId = programMap[programKey];
            } else {
              // Auto-create missing program
              try {
                const newProgram = await prisma.studyProgram.create({
                  data: { name: programName }
                });
                programMap[programKey] = newProgram.id;
                finalStudyProgramId = newProgram.id;
              } catch (err) {
                console.error("Error auto-creating study program:", err);
              }
            }
          }
        }

        await prisma.student.create({
          data: {
            fullName: String(studentData.fullName),
            email: String(email),
            phoneNumber: String(studentData.phoneNumber),
            councelorName: studentData.councelorName || null,
            feeDealt: parseFloat(studentData.feeDealt) || null,
            remarks: studentData.remarks || null,
            source: studentData.source || null,
            agentSourceDetails: studentData.agentSourceDetails || null,
            assignedCallCenter: studentData.assignedCallCenter || null,
            parentsName: studentData.parentsName || null,
            parentsNumber: studentData.parentsNumber || null,
            address: studentData.address || null,
            previousSchool: studentData.previousSchool || null,
            location: studentData.location || null,
            isAdmitted: false,
            numberOfCollegeVisits: 0,
            studyProgramId: finalStudyProgramId,
            zoneId: 1, // Default
            intakeId: 1, // Default
            nextFollowUpDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
        successCount++;
      } catch (err) {
        // If duplicate (P2002), just skip
        if (err.code === "P2002") {
          skippedCount++;
        } else {
          console.error("Error creating individual student in bulk:", err);
          skippedCount++; // Skip on other errors too
        }
      }
    }

    res.json({ success: true, successCount, skippedCount });
  } catch (err) {
    console.error("Bulk upload error:", err);
    res.status(500).json({ error: "Failed to process bulk upload", details: err.message });
  }
});


// Update student zone
app.patch("/api/students/:studentNumber/zone", authenticateToken, async (req, res) => {
  try {
    const { studentNumber } = req.params;
    const { zoneId, councelorName, handoffNote } = req.body;
    
    const updateData = { zoneId: parseInt(zoneId) };
    if (councelorName) updateData.councelorName = councelorName;
    if (handoffNote) updateData.handoffNote = handoffNote;
    if (councelorName || handoffNote) updateData.assignedAt = new Date();

    const student = await prisma.student.update({
      where: { studentNumber: parseInt(studentNumber) },
      data: updateData,
      include: { zone: true }
    });
    res.json(student);
  } catch (err) {
    console.error("Error updating student zone:", err);
    res.status(500).json({ error: "Failed to update zone" });
  }
});


// Public registration endpoint (no auth required)
app.post("/api/public/register", async (req, res) => {
  try {
    const { fullName, email, phoneNumber, intakeId, studyProgramId, source, remarks, location, parentsName, parentsNumber, address, previousSchool } = req.body;

    // Check if student already exists
    let student = await prisma.student.findFirst({
      where: {
        OR: [
          { email: email },
          { phoneNumber: phoneNumber }
        ]
      }
    });

    const leadSource = source || "Website";
    const leadLocation = leadSource === "Website" ? "Website" : location;

    if (student) {
      // Update existing student
      student = await prisma.student.update({
        where: { studentNumber: student.studentNumber },
        data: {
          location: leadLocation || student.location,
          numberOfCollegeVisits: { increment: 1 },
          remarks: remarks ? `${student.remarks}\n[New Visit]: ${remarks}` : student.remarks,
        }
      });
    } else {
      // Create new student
      student = await prisma.student.create({
        data: {
          fullName,
          email,
          phoneNumber,
          parentsName,
          parentsNumber,
          address,
          previousSchool,
          location: leadLocation,
          remarks,
          studyProgramId: parseInt(studyProgramId) || 1,
          intakeId: parseInt(intakeId) || 1,
          source: leadSource,
          zoneId: 1, // Default
          numberOfCollegeVisits: 1,
          entryDate: new Date(), // Record registration time
          nextFollowUpDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Default 24h follow up
        },
      });
    }

    // Always create a visit record if it's a "College Visit"
    if (source === "College Visit") {
      await prisma.studentVisit.create({
        data: {
          studentNumber: student.studentNumber,
          visitLocation: location || "Unknown",
          visitRemarks: remarks || "Public visit registration",
          visitStatus: "Completed",
          contactMethod: "Physical Visit",
          addedBy: "Self (Public Form)",
        }
      });
    }

    // Send automated welcome email if enabled
    try {
      const autoEmailSetting = await prisma.systemSetting.findUnique({ where: { key: 'auto_send_welcome_email' } });
      if (autoEmailSetting?.value === 'true') {
        const program = await prisma.studyProgram.findUnique({ where: { id: student.studyProgramId } });
        const welcomeSubject = `Welcome to Texas College! - ${program?.name || 'Inquiry'}`;
        const welcomeBody = `
          <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
            <h2 style="color: #4f46e5;">Hello ${student.fullName},</h2>
            <p>Thank you for registering your interest in <strong>Texas College</strong>!</p>
            <p>We have received your application for the <strong>${program?.name || 'chosen'}</strong> program. Our admissions counselor will contact you shortly at <strong>${student.phoneNumber}</strong> to provide more details.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #666;">This is an automated message. Please do not reply directly to this email.</p>
            <p style="font-weight: bold; color: #333;">Texas College Admissions Team</p>
          </div>
        `;
        // Send email in background
        sendEmail(student.email, welcomeSubject, welcomeBody).catch(e => console.error("Auto-email failed:", e.message));
      }
    } catch (emailErr) {
      console.warn("Failed to check auto-email settings:", emailErr.message);
    }

    res.json({ success: true, message: "Registration submitted successfully", studentNumber: student.studentNumber });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to register" });
  }
});

// Get a single student
app.get("/api/students/:id", authenticateToken, async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
      include: {
        studyProgram: true,
        zone: true,
        intake: true,
        calls: true,
        visits: true,
      },
    });
    if (!student) return res.status(404).json({ error: "Student not found" });
    if (
      isCallCenterRole(req) &&
      !isRole(req, "call center supervisor") &&
      student.assignedCallCenter !== req.user.fullName
    ) {
      return res.status(403).json({ error: "Access denied" });
    }
    if (
      isAgentRole(req) &&
      (student.source !== "Agent" || student.agentSourceDetails !== req.user.fullName)
    ) {
      return res.status(403).json({ error: "Access denied" });
    } else if (hasPermission(req, 'view_assigned_students') && !isAgentRole(req)) {
      if (isCallCenterRole(req) && student.assignedCallCenter !== req.user.fullName) {
        return res.status(403).json({ error: "Access denied" });
      } else if (!isCallCenterRole(req) && student.councelorName !== req.user.fullName) {
        return res.status(403).json({ error: "Access denied" });
      }
    }
    res.json(student);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Bulk update students (for bulk assignment, etc.)
app.post("/api/students/bulk-update", authenticateToken, async (req, res) => {
  const { ids, data } = req.body;
  if (!Array.isArray(ids) || !data) return res.status(400).json({ error: "ids and data are required" });

  try {
    const studentNumbers = ids.map(id => parseInt(id));
    
    // Automatically set assignedAt if reassigned
    const updatePayload = { ...data };
    if (data.assignedCallCenter !== undefined) {
      updatePayload.assignedAt = new Date();
    }

    await prisma.student.updateMany({
      where: { studentNumber: { in: studentNumbers } },
      data: updatePayload
    });

    await logActivity(req.user, req.ip, "BULK_UPDATE", "Student", null, `Bulk updated ${ids.length} students: ${JSON.stringify(updatePayload)}`);
    res.json({ success: true, message: `Updated ${ids.length} students.` });
  } catch (err) {
    console.error("Bulk update error:", err);
    res.status(500).json({ error: "Failed to bulk update students", details: err.message });
  }
});

// Update a student
app.put("/api/students/:id", authenticateToken, async (req, res) => {
  try {
    const existing = await prisma.student.findUnique({
      where: { studentNumber: parseInt(req.params.id) },
    });
    if (!existing) return res.status(404).json({ error: "Student not found" });
    if (
      isCallCenterRole(req) &&
      !isRole(req, "call center supervisor") &&
      existing.assignedCallCenter !== req.user.fullName
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    const data = { ...req.body };

    // Restrict sensitive fields for non-admin users
    if (!isAdminRole(req)) {
      const restrictedFields = ["feeDealt", "assignedCallCenter", "councelorName"];
      const allowedRoles = ["Counselor", "ProgramHead", "DepartmentHead", "Counsellor"]; // Include variations

      restrictedFields.forEach(field => {
        if (allowedRoles.some(role => isRole(req, role))) {
          const originalValue = existing[field];
          // If originalValue exists and is not empty, only Admin can change it
          if (originalValue && originalValue !== "" && originalValue !== 0) {
            delete data[field];
          }
        } else {
          // Other roles (like Agent) can never touch these fields
          delete data[field];
        }
      });
    }
    if (isCallCenterRole(req)) {
      const allowedFields = [
        "callCenterCallDetails",
        "remarks",
        "agentSourceDetails",
        "plannedVisitDate",
        "nextFollowUpDate",
        "studyProgramId",
      ];
      Object.keys(data).forEach((key) => {
        if (!allowedFields.includes(key)) delete data[key];
      });
    }
    delete data.studentNumber; // Ensure we don't accidentally map it

    // Delete populated relation objects if frontend accidentally sent them
    delete data.studyProgram;
    delete data.zone;
    delete data.intake;
    delete data.visits;
    delete data.calls;

    // Prisma relations need specific nested update syntax
    if (data.studyProgramId) {
      data.studyProgram = { connect: { id: parseInt(data.studyProgramId) } };
    }
    if (data.zoneId) {
      data.zone = { connect: { id: parseInt(data.zoneId) } };
    }
    if (data.intakeId) {
      data.intake = { connect: { id: parseInt(data.intakeId) } };
    }
    // Remove raw IDs so Prisma doesn't crash on 'unknown argument'
    delete data.studyProgramId;
    delete data.zoneId;
    delete data.intakeId;

    // Fix string formatting so empty inputs don't crash expected types
    if (
      data.feeDealt === "" ||
      data.feeDealt === null ||
      data.feeDealt === undefined
    ) {
      data.feeDealt = null;
    } else {
      data.feeDealt = parseFloat(data.feeDealt) || null;
    }

    if (data.plannedVisitDate) data.plannedVisitDate = new Date(data.plannedVisitDate);
    if (data.nextFollowUpDate) data.nextFollowUpDate = new Date(data.nextFollowUpDate);

    // Set admission date if just admitted
    if (data.isAdmitted === true && !existing.isAdmitted) {
      data.admissionDate = new Date();
    } else if (data.isAdmitted === false) {
      data.admissionDate = null;
    }

    const student = await prisma.student.update({
      where: { studentNumber: parseInt(req.params.id) },
      data,
    });
    res.json(student);
  } catch (error) {
    console.error("Update student error:", error);
    if (error.code === "P2002") {
      const target = error.meta?.target || error.message;
      if (target.includes("email")) {
        return res.status(400).json({
          error: "Email already exists. Use a different email.",
          details: error.message,
        });
      }
      if (target.includes("phoneNumber")) {
        return res.status(400).json({
          error: "Phone number already exists. Use a different phone number.",
          details: error.message,
        });
      }
    }
    res.status(500).json({ error: "Failed to update student", details: error.message });
  }
});

// Get all users
app.get("/api/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { fullName: 'asc' },
      include: { assignedPrograms: true }
    });

    // Get assigned student counts for all users
    const studentCounts = await prisma.student.groupBy({
      by: ['assignedCallCenter'],
      _count: {
        _all: true
      },
      where: {
        assignedCallCenter: { not: null, not: "" },
        isDeleted: false
      }
    });

    const countMap = {};
    studentCounts.forEach(c => {
      countMap[c.assignedCallCenter] = c._count._all;
    });

    // Filter out system password, return extension info and assigned count
    // Auto-expire online status: no heartbeat in 3 min = offline
    const threeMinAgo = new Date(Date.now() - 3 * 60 * 1000);
    const usersWithStatus = users.map(u => {
      let isOnline = u.isOnline;
      if (isOnline && u.lastActiveAt && new Date(u.lastActiveAt) < threeMinAgo) {
        isOnline = false;
      }
      // Determine presence status
      let presenceStatus = 'offline';
      if (isOnline) {
        const idleMs = u.lastActiveAt ? Date.now() - new Date(u.lastActiveAt).getTime() : null;
        presenceStatus = (idleMs !== null && idleMs < 2 * 60 * 1000) ? 'active' : 'idle';
      }
      return {
        id: u.id,
        fullName: u.fullName,
        phoneNumber: u.phoneNumber,
        contactPerson: u.contactPerson,
        username: u.username,
        email: u.email,
        role: u.role,
        roleId: u.roleId,
        isActive: u.isActive,
        extension: u.extension || null,
        hasSipPassword: !!u.sipPassword,
        assignedCount: countMap[u.fullName] || 0,
        assignedPrograms: u.assignedPrograms || [],
        lastLoginAt: u.lastLoginAt,
        lastActiveAt: u.lastActiveAt,
        isOnline,
        presenceStatus,
        activeMs: isOnline && u.lastLoginAt ? Date.now() - new Date(u.lastLoginAt).getTime() : null,
        idleMs: isOnline && u.lastActiveAt ? Date.now() - new Date(u.lastActiveAt).getTime() : null
      };
    });
    res.json(usersWithStatus);
  } catch (err) {
    console.error("Fetch users error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/dialer/users — all users with extension details for admin assignment panel
app.get('/api/dialer/users', authenticateToken, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { fullName: 'asc' },
    });
    res.json(
      users.map(u => ({
        id: u.id,
        fullName: u.fullName,
        phoneNumber: u.phoneNumber,
        contactPerson: u.contactPerson,
        username: u.username,
        role: u.role,
        isActive: u.isActive,
        extension: u.extension || '',
        sipPassword: u.sipPassword || '',  // returned for admin only
        hasSipPassword: !!u.sipPassword,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create a user
app.post("/api/users", async (req, res) => {
  try {
    let roleName = req.body.role;
    let roleId = req.body.roleId ? parseInt(req.body.roleId) : undefined;
    const assignedProgramIds = req.body.assignedProgramIds;

    if (!roleName && roleId) {
      const role = await prisma.role.findUnique({ where: { id: roleId } });
      if (!role) return res.status(400).json({ error: "Invalid role selected" });
      roleName = role.name;
    }

    const user = await prisma.user.create({
      data: {
        username: req.body.username,
        email: req.body.email,
        password: req.body.password,
        fullName: req.body.fullName,
        role: roleName,
        roleId: roleId,
        extension: req.body.extension,
        sipPassword: req.body.sipPassword,
        phoneNumber: req.body.phoneNumber,
        contactPerson: req.body.contactPerson,
        assignedPrograms: {
          connect: (assignedProgramIds || []).map(id => ({ id: parseInt(id) }))
        }
      },
    });
    res.status(201).json({ success: true });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: "Failed to create user" });
  }
});

// Get single user
app.get("/api/users/:id", async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    // Return user without password
    const { password, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Update user
app.put("/api/users/:id", async (req, res) => {
  try {
    const { assignedProgramIds, ...data } = req.body;

    // Clean up fields that Prisma rejects during an update
    delete data.id;
    delete data.createdAt;
    delete data.updatedAt;
    delete data.roleRef;
    delete data.assignedPrograms;

    if (data.roleId) data.roleId = parseInt(data.roleId);
    if (!data.password) delete data.password; // Don't override with empty password

    if (!data.role && data.roleId) {
      const role = await prisma.role.findUnique({ where: { id: data.roleId } });
      if (role) data.role = role.name;
    }

    // Allow saving the Issabel extension number
    if (data.extension !== undefined) {
      data.extension = data.extension ? data.extension.trim() : null;
    }

    // Allow saving the SIP password
    if (data.sipPassword !== undefined) {
      data.sipPassword = data.sipPassword ? data.sipPassword.trim() : null;
    }

    // Handle program assignments (Always set to clear if empty)
    if (assignedProgramIds !== undefined) {
      data.assignedPrograms = {
        set: assignedProgramIds.map(id => ({ id: parseInt(id) }))
      };
    }

    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    res.json({ success: true });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: "Failed to update user", details: err.message });
  }
});

// Delete user
app.delete("/api/users/:id", authenticateToken, async (req, res) => {
  try {
    // Optionally prevent deleting the last admin/yourself
    await prisma.user.delete({
      where: { id: parseInt(req.params.id) },
    });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: "Failed to delete user" });
  }
});


const amiClients = {};
function getAmiClient(port, host, user, secret) {
  const key = `${host}:${port}`;
  if (!amiClients[key]) {
    console.log("Creating new AMI connection for", key);
    const AsteriskManager = require('asterisk-manager');
    const ami = new AsteriskManager(port, host, user, secret, true);
    ami.keepConnected();
    ami.on('error', (err) => console.error(`AMI Connection Error [${key}]:`, err));
    
    
    
    ami.on('managerevent', (evt) => {
      console.log("AMI EVENT:", evt.event, evt.actionid);
      if (evt.event && evt.event.toLowerCase() === 'originateresponse') {
         console.log("ORIGINATE RESPONSE RECEIVED:", evt);
      }
    });

    ami.on('originateresponse', async (evt) => {
      const actionId = evt.actionid;
      if (actionId && actionId.startsWith('broadcast_')) {
        let status = 'Unknown';
        if (evt.response === 'Success' || evt.reason === '4') {
          status = 'Answered';
        } else if (evt.reason === '5') {
          status = 'Busy';
        } else if (evt.reason === '8') {
          status = 'Congestion';
        } else if (evt.reason === '0' || evt.reason === '3') {
          status = 'No Answer';
        } else {
          status = 'Failed';
        }

        try {
          await prisma.voiceBroadcastLog.update({
            where: { actionId: actionId },
            data: { status: status }
          });
          console.log(`Broadcast [${actionId}] updated to ${status}`);
        } catch (e) {}
      }
    });
    amiClients[key] = ami;
  }
  return amiClients[key];
}


// ─── Issabel PBX Dialer ──────────────────────────────────────────────────────
// POST /api/dialer/originate
// Triggers a 2-leg click-to-call via Asterisk Manager Interface (AMI)
app.post("/api/dialer/originate", authenticateToken, async (req, res) => {
  const { studentPhone, agentExtension, studentNumber } = req.body;

  if (!studentPhone || !agentExtension) {
    return res.status(400).json({ error: "studentPhone and agentExtension are required" });
  }

  let { host, port, user, secret, context, chPrefix, dialPrefix } = await getDialerSettings(req);

  const cleanPhone = studentPhone.replace(/\D/g, '');
  const fullNumber = (dialPrefix || '') + cleanPhone;

  try {
    const ami = getAmiClient(port, host, user, secret);

    ami.action({
      'Action': 'Originate',
      'Channel': `${chPrefix}/${agentExtension}`,
      'Context': context,
      'Exten': fullNumber,
      'Priority': 1,
      'CallerID': `LMS Call <${fullNumber}>`,
      'Async': 'yes'
    }, (err, response) => {
      console.log('AMI Originate Response:', response);
      if (err) {
        console.error('AMI Originate Error:', err);
      }
    });

    res.json({ success: true, message: `Call initiated to ${fullNumber}` });
  } catch (err) {
    console.error('Dialer error:', err);
    res.status(500).json({
      error: 'Failed to initiate call via Issabel.',
      details: err.message
    });
  }
});

// POST /api/dialer/broadcast
// Triggers voice broadcast to a list of students
app.post("/api/dialer/broadcast", authenticateToken, async (req, res) => {
  const { studentNumbers, recordingName } = req.body;
  if (!studentNumbers || !Array.isArray(studentNumbers) || !recordingName) {
    return res.status(400).json({ error: "studentNumbers array and recordingName are required" });
  }

  try {
    let { host, port, user, secret, dialPrefix, context } = await getDialerSettings(req);
    const students = await prisma.student.findMany({
      where: { studentNumber: { in: studentNumbers.map(n => parseInt(n)) } },
      select: { studentNumber: true, phoneNumber: true, callCenterCallDetails: true }
    });

    const ami = getAmiClient(port, host, user, secret);

    const timestamp = new Date().toLocaleString();
    const autoNote = `[${timestamp}] 📢 Voice Broadcast sent (Recording: ${recordingName}) by ${req.user.fullName}`;
    const userName = req.user.fullName;

    // Send response immediately to avoid timeout
    res.json({ success: true, message: `Broadcast queued for ${students.length} students.` });

    // Process in background
    (async () => {
      try {
        const BATCH_SIZE = 15;
        const BATCH_DELAY_MS = 30000; // 30 seconds between batches

        for (let i = 0; i < students.length; i += BATCH_SIZE) {
          const batch = students.slice(i, i + BATCH_SIZE);
          
          for (const student of batch) {
            if (!student.phoneNumber) continue;
            const cleanPhone = student.phoneNumber.replace(/\D/g, '');
            const fullNumber = (dialPrefix || '') + cleanPhone;
            student.actionId = `broadcast_${student.studentNumber}_${Date.now()}_${Math.floor(Math.random()*1000)}`;
            
            ami.action({
              'Action': 'Originate',
              'Channel': `Local/${fullNumber}@${context}`,
              'Application': 'Playback',
              'Data': `custom/${recordingName}`,
              'CallerID': `LMS Broadcast <0000>`,
              'Async': 'yes',
              'actionid': student.actionId
            }, (err, response) => {
              if (err) console.log(`[BROADCAST CALLBACK] Number: ${fullNumber}, Error:`, err);
            });
            
            await new Promise(r => setTimeout(r, 200)); // Short delay between individual calls in a batch
            
            // Log the broadcast in the DB immediately
            const updatedDetails = student.callCenterCallDetails ? `${autoNote}\n${student.callCenterCallDetails}` : autoNote;
            await prisma.student.update({
              where: { studentNumber: student.studentNumber },
              data: { callCenterCallDetails: updatedDetails }
            });
            
            await prisma.voiceBroadcastLog.create({
              data: {
                phoneNumber: student.phoneNumber || '',
                studentNumber: student.studentNumber,
                recordingName: recordingName,
                status: "Initiated",
                initiatedBy: userName,
                actionId: student.actionId
              }
            });
          }
          
          // Wait before processing the next batch of 15
          if (i + BATCH_SIZE < students.length) {
            console.log(`[BROADCAST] Sent 15 calls. Waiting 30s before sending the next batch...`);
            await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
          }
        }
      } catch (bgErr) {
        console.error('Background broadcast error:', bgErr);
      }
    })();
  } catch (err) {
    console.error('Dialer broadcast error:', err);
    res.status(500).json({ error: 'Failed to initiate broadcast.', details: err.message });
  }
});

// POST /api/dialer/broadcast-raw
// Triggers voice broadcast to a list of raw phone numbers (no db interaction)
app.post("/api/dialer/broadcast-raw", authenticateToken, async (req, res) => {
  const { phoneNumbers, recordingName } = req.body;
  if (!phoneNumbers || !Array.isArray(phoneNumbers) || !recordingName) {
    return res.status(400).json({ error: "phoneNumbers array and recordingName are required" });
  }

  try {
    let { host, port, user, secret, dialPrefix, context } = await getDialerSettings(req);
    const ami = getAmiClient(port, host, user, secret);
    const userName = req.user.fullName;

    res.json({ success: true, message: `Raw broadcast queued for ${phoneNumbers.length} numbers.` });

    (async () => {
      try {
        const BATCH_SIZE = 15;
        const BATCH_DELAY_MS = 30000; // 30 seconds between batches

        for (let i = 0; i < phoneNumbers.length; i += BATCH_SIZE) {
          const batch = phoneNumbers.slice(i, i + BATCH_SIZE);
          
          for (const phone of batch) {
            if (!phone || typeof phone !== 'string') continue;
            const cleanPhone = phone.replace(/\D/g, '');
            if (!cleanPhone) continue;

            const fullNumber = (dialPrefix || '') + cleanPhone;
            const actionId = `broadcast_raw_${cleanPhone}_${Date.now()}_${Math.floor(Math.random()*1000)}`;
            
            ami.action({
              'Action': 'Originate',
              'Channel': `Local/${fullNumber}@${context}`,
              'Application': 'Playback',
              'Data': `custom/${recordingName}`,
              'CallerID': `LMS Broadcast <0000>`,
              'Async': 'yes',
              'actionid': actionId
            }, (err) => {
              if (err) console.error(`Broadcast Originate error for ${fullNumber}:`, err);
            });
            
            await prisma.voiceBroadcastLog.create({
              data: {
                phoneNumber: fullNumber,
                recordingName: recordingName,
                status: "Initiated",
                initiatedBy: userName,
                actionId: actionId
              }
            });

            await new Promise(r => setTimeout(r, 200)); // Short delay between individual calls in a batch
          }

          // Wait before processing the next batch of 15
          if (i + BATCH_SIZE < phoneNumbers.length) {
            console.log(`[RAW BROADCAST] Sent 15 calls. Waiting 30s before sending the next batch...`);
            await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
          }
        }
      } catch (bgErr) {
        console.error('Background raw broadcast error:', bgErr);
      }
    })();
  } catch (err) {
    console.error('Dialer broadcast-raw error:', err);
    res.status(500).json({ error: 'Failed to initiate raw broadcast.', details: err.message });
  }
});

// GET /api/dialer/broadcast/history
app.get("/api/dialer/broadcast/history", authenticateToken, async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    let whereClause = {};

    if (status && status !== 'all') {
      whereClause.status = status;
    }

    if (startDate || endDate) {
      whereClause.broadcastDate = {};
      if (startDate) {
        whereClause.broadcastDate.gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        whereClause.broadcastDate.lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    const logs = await prisma.voiceBroadcastLog.findMany({
      where: whereClause,
      orderBy: { broadcastDate: 'desc' },
      take: 500
    });
    res.json(logs);
  } catch (err) {
    console.error('Fetch broadcast history error:', err);
    res.status(500).json({ error: 'Failed to fetch history', details: err.message });
  }
});

// POST /api/webhooks/issabel-cdr
// Unauthenticated webhook from Issabel server to report call status
app.post("/api/webhooks/issabel-cdr", async (req, res) => {
  try {
    const { phoneNumber, status } = req.body;
    
    if (!phoneNumber || !status) {
      return res.status(400).json({ error: 'Missing phoneNumber or status' });
    }

    // Try to update any 'Initiated' broadcast log for this phone number (latest first)
    const logs = await prisma.voiceBroadcastLog.findMany({
      where: { 
        phoneNumber: phoneNumber,
        status: 'Initiated'
      },
      orderBy: { broadcastDate: 'desc' },
      take: 1
    });

    if (logs.length > 0) {
      await prisma.voiceBroadcastLog.update({
        where: { id: logs[0].id },
        data: { status: status }
      });
      console.log(`[Webhook] Updated broadcast status for ${phoneNumber} to ${status}`);
    } else {
      console.log(`[Webhook] No 'Initiated' broadcast found for ${phoneNumber}`);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Webhook issabel-cdr error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/dialer/extensions
// Returns a list of active users and their extensions
app.get("/api/dialer/extensions", authenticateToken, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true, extension: { not: null } },
      select: { fullName: true, extension: true, role: true }
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch extensions", details: err.message });
  }
});

// POST /api/dialer/transfer
// Transfers an active call from agentExtension to targetExtension
app.post("/api/dialer/transfer", authenticateToken, async (req, res) => {
  const { agentExtension, targetExtension } = req.body;
  if (!agentExtension || !targetExtension) {
    return res.status(400).json({ error: "agentExtension and targetExtension are required" });
  }

  const { host, port, user, secret, context, chPrefix } = await getDialerSettings(req);

  try {
    const AsteriskManager = require('asterisk-manager');

    await new Promise((resolve, reject) => {
      const ami = new AsteriskManager(port, host, user, secret, true);

      ami.on('error', (err) => reject(new Error('Failed to connect to Issabel AMI: ' + err.message)));
      ami.keepConnected();

      let channels = [];

      ami.on('status', function (evt) {
        channels.push(evt);
      });

      ami.on('statuscomplete', function () {
        const agentPrefix = `${chPrefix}/${agentExtension}-`;
        const agentChannel = channels.find(c => c.channel && c.channel.startsWith(agentPrefix) && (c.channelstate === '6' || c.channelstatedesc === 'Up'));

        if (!agentChannel) {
          ami.disconnect();
          return reject(new Error(`Could not find an active call for extension ${agentExtension}`));
        }

        const peerChannel = agentChannel.bridgedchannel || agentChannel.link;
        if (!peerChannel) {
          ami.disconnect();
          return reject(new Error(`Call found, but it is not bridged to another party (cannot transfer).`));
        }

        // Redirect the peer (the student) to the target extension
        ami.action({
          'Action': 'Redirect',
          'Channel': peerChannel,
          'Exten': targetExtension,
          'Context': context,
          'Priority': '1'
        }, (err, response) => {
          ami.disconnect();
          if (err) return reject(new Error('Transfer failed: ' + JSON.stringify(err)));
          resolve(response);
        });
      });

      ami.action({ 'Action': 'Status' });
    });

    res.json({ success: true, message: `Call transferred to extension ${targetExtension}.` });
  } catch (err) {
    console.error('Dialer transfer error:', err);
    res.status(500).json({ error: 'Failed to transfer call.', details: err.message });
  }
});

// POST /api/dialer/hangup
app.post("/api/dialer/hangup", authenticateToken, async (req, res) => {
  const { agentExtension } = req.body;
  if (!agentExtension) return res.status(400).json({ error: "agentExtension is required" });

  const { host, port, user, secret, chPrefix } = await getDialerSettings(req);

  try {
    const AsteriskManager = require('asterisk-manager');

    await new Promise((resolve, reject) => {
      const ami = new AsteriskManager(port, host, user, secret, true);
      ami.on('error', (err) => reject(new Error('Failed to connect to Issabel AMI: ' + err.message)));
      ami.keepConnected();

      ami.action({
        'Action': 'Command',
        'Command': 'core show channels concise'
      }, (err, response) => {
        if (err || !response || !response.content) {
          ami.disconnect();
          return reject(new Error('Failed to query active channels.'));
        }

        // Parse the concise output (format: Channel!Context!Exten!Priority!State!Application!Data!...)
        const lines = response.content.split('\n');
        let targetChannel = null;

        for (const line of lines) {
          if (line.includes(agentExtension)) {
            // The first part before the '!' is the channel name
            targetChannel = line.split('!')[0];
            if (targetChannel) break;
          }
        }

        if (!targetChannel) {
          ami.disconnect();
          return reject(new Error(`No active call found for extension ${agentExtension}.`));
        }

        ami.action({
          'Action': 'Hangup',
          'Channel': targetChannel.trim()
        }, (err, response) => {
          ami.disconnect();
          if (err) return reject(new Error('Hangup failed: ' + JSON.stringify(err)));
          resolve(response);
        });
      });
    });

    res.json({ success: true, message: "Call terminated." });
  } catch (err) {
    console.error('Hangup error:', err);
    res.status(500).json({ error: 'Failed to hang up call.', details: err.message });
  }
});

// POST /api/students/bulk-soft-delete
app.post("/api/students/bulk-soft-delete", authenticateToken, async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: "No student IDs provided" });
  }

  try {
    const studentNumbers = ids.map(id => parseInt(id));

    await prisma.student.updateMany({
      where: { studentNumber: { in: studentNumbers } },
      data: { isDeleted: true }
    });

    await logActivity(req.user, req.ip, "BULK_SOFT_DELETE", "Student", null, `Bulk soft-deleted ${ids.length} students`);
    res.json({ success: true });
  } catch (err) {
    console.error('Bulk soft delete error:', err);
    res.status(500).json({ error: "Failed to bulk delete students", details: err.message });
  }
});

// POST /api/students/:id/soft-delete
app.post("/api/students/:id/soft-delete", authenticateToken, async (req, res) => {
  const sNum = parseInt(req.params.id);
  console.log(`[SoftDelete] Attempting to delete student ${sNum} by user ${req.user.fullName}`);
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: sNum }
    });

    if (!student) {
      console.error(`[SoftDelete] Student ${sNum} not found`);
      return res.status(404).json({ error: "Student not found" });
    }

    const updatedStudent = await prisma.student.update({
      where: { studentNumber: sNum },
      data: { isDeleted: true }
    });

    await logActivity(req.user, req.ip, "SOFT_DELETE", "Student", updatedStudent.studentNumber, `Soft-deleted student: ${updatedStudent.fullName}`);
    res.json({ success: true });
  } catch (err) {
    console.error(`[SoftDelete] Error deleting student ${sNum}:`, err);
    res.status(500).json({ error: "Failed to soft delete student", details: err.message });
  }
});

// POST /api/students/:id/restore
app.post("/api/students/:id/restore", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const student = await prisma.student.update({
      where: { studentNumber: parseInt(req.params.id) },
      data: { isDeleted: false }
    });
    await logActivity(req.user, req.ip, "RESTORE", "Student", student.studentNumber, `Restored student: ${student.fullName}`);
    res.json({ success: true });
  } catch (err) {
    console.error('Restore error:', err);
    res.status(500).json({ error: "Failed to restore student" });
  }
});

// DELETE /api/students/:id (Permanent Delete)
app.delete("/api/students/:id", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    // First delete related visits and calls
    await prisma.studentVisit.deleteMany({ where: { studentNumber: parseInt(req.params.id) } });
    await prisma.callCenterCall.deleteMany({ where: { studentNumber: parseInt(req.params.id) } });

    const student = await prisma.student.delete({
      where: { studentNumber: parseInt(req.params.id) }
    });

    await logActivity(req.user, req.ip, "HARD_DELETE", "Student", req.params.id, `Permanently deleted student: ${student.fullName}`);
    res.json({ success: true });
  } catch (err) {
    console.error('Permanent delete error:', err);
    res.status(500).json({ error: "Failed to permanently delete student" });
  }
});

// POST /api/students/bulk-permanent-delete
app.post("/api/students/bulk-permanent-delete", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "Invalid data" });

    await prisma.studentVisit.deleteMany({ where: { studentNumber: { in: ids } } });
    await prisma.callCenterCall.deleteMany({ where: { studentNumber: { in: ids } } });

    await prisma.student.deleteMany({ where: { studentNumber: { in: ids } } });

    await logActivity(req.user, req.ip, "BULK_HARD_DELETE", "Student", null, `Permanently deleted ${ids.length} students`);
    res.json({ success: true, count: ids.length });
  } catch (err) {
    console.error('Bulk permanent delete error:', err);
    res.status(500).json({ error: "Failed to bulk permanently delete students" });
  }
});

// POST /api/students/bulk-restore
app.post("/api/students/bulk-restore", authenticateToken, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "Invalid data" });

    await prisma.student.updateMany({
      where: { studentNumber: { in: ids } },
      data: { isDeleted: false }
    });

    await logActivity(req.user, req.ip, "BULK_RESTORE", "Student", null, `Restored ${ids.length} students`);
    res.json({ success: true, count: ids.length });
  } catch (err) {
    console.error('Bulk restore error:', err);
    res.status(500).json({ error: "Failed to bulk restore students" });
  }
});
// ─────────────────────────────────

// Helper: load dialer settings from DB (falls back to .env)
const getDialerSettings = async (req) => {
  const keys = [
    'issabel_host',
    'issabel_port',
    'issabel_user',
    'issabel_secret',
    'issabel_context',
    'issabel_channel_prefix',
    'issabel_wss_port',
    'dial_prefix',
    'issabel_use_client_ip'
  ];
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: keys } }
  });
  const db = {};
  rows.forEach(r => { db[r.key] = r.value; });

  let host = process.env.AMI_HOST_OVERRIDE || db.issabel_host || process.env.ISSABEL_HOST || '127.0.0.1';
  const useClientIp = (db.issabel_use_client_ip || 'false') === 'true';

  if (useClientIp && req) {
    let clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;
    if (clientIp) {
      if (clientIp.includes(',')) {
        clientIp = clientIp.split(',')[0].trim();
      }
      if (clientIp.startsWith('::ffff:')) {
        clientIp = clientIp.substring(7);
      }
      if (clientIp === '::1') {
        clientIp = '127.0.0.1';
      }
      if (clientIp && clientIp !== '127.0.0.1' && clientIp !== 'localhost') {
        console.log(`[AMI Settings] Overriding dialer host with client IP: ${clientIp} (original host: ${host})`);
        host = clientIp;
      }
    }
  }

  return {
    host,
    port: parseInt(db.issabel_port || process.env.ISSABEL_PORT || '5038'),
    user: db.issabel_user || process.env.ISSABEL_USER || 'lmsuser',
    secret: db.issabel_secret || process.env.ISSABEL_SECRET || '',
    context: db.issabel_context || process.env.ISSABEL_CONTEXT || 'from-internal',
    chPrefix: db.issabel_channel_prefix || process.env.ISSABEL_CHANNEL_PREFIX || 'SIP',
    dialPrefix: db.dial_prefix || '',
    wssPort: db.issabel_wss_port || '8089',
    useClientIp
  };
};

// GET /api/dialer/settings — return current settings (secret masked)
app.get('/api/dialer/settings', authenticateToken, async (req, res) => {
  try {
    const keys = [
      'issabel_host',
      'issabel_port',
      'issabel_user',
      'issabel_secret',
      'issabel_context',
      'issabel_channel_prefix',
      'issabel_wss_port',
      'dial_prefix',
      'issabel_use_client_ip'
    ];
    const rows = await prisma.systemSetting.findMany({
      where: { key: { in: keys } }
    });
    const db = {};
    rows.forEach(r => { db[r.key] = r.value; });
    res.json({
      issabel_host: db.issabel_host || process.env.ISSABEL_HOST || '',
      issabel_port: db.issabel_port || process.env.ISSABEL_PORT || '5038',
      issabel_user: db.issabel_user || process.env.ISSABEL_USER || 'lmsuser',
      issabel_secret: db.issabel_secret || process.env.ISSABEL_SECRET || '',
      issabel_context: db.issabel_context || process.env.ISSABEL_CONTEXT || 'from-internal',
      issabel_channel_prefix: db.issabel_channel_prefix || process.env.ISSABEL_CHANNEL_PREFIX || 'SIP',
      issabel_wss_port: db.issabel_wss_port || '8089',
      dial_prefix: db.dial_prefix || '',
      issabel_use_client_ip: db.issabel_use_client_ip || 'false',
    });
  } catch (err) {
    console.error('Get dialer settings error:', err);
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

// POST /api/dialer/settings — save/upsert all settings
app.post('/api/dialer/settings', authenticateToken, async (req, res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Admin only' });
  try {
    const allowed = [
      'issabel_host',
      'issabel_port',
      'issabel_user',
      'issabel_secret',
      'issabel_context',
      'issabel_channel_prefix',
      'issabel_wss_port',
      'dial_prefix',
      'issabel_use_client_ip'
    ];
    const updates = allowed.filter(k => req.body[k] !== undefined).map(k =>
      prisma.systemSetting.upsert({
        where: { key: k },
        update: { value: String(req.body[k]) },
        create: { key: k, value: String(req.body[k]) },
      })
    );
    await Promise.all(updates);
    res.json({ success: true });
  } catch (err) {
    console.error('Save dialer settings error:', err);
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

// POST /api/dialer/test-connection — verify AMI reachability
app.post('/api/dialer/test-connection', authenticateToken, async (req, res) => {
  try {
    const { host, port, user: amiUser, secret } = await getDialerSettings(req);
    if (!host || !secret) {
      return res.status(400).json({ error: 'Issabel host and secret are required. Please configure them first.' });
    }
    const AsteriskManager = require('asterisk-manager');
    await new Promise((resolve, reject) => {
      const ami = new AsteriskManager(port, host, amiUser, secret, true);
      const timeout = setTimeout(() => {
        try { ami.disconnect(); } catch (_) { }
        reject(new Error(`Connection timed out after 8s. Check host (${host}:${port}) and firewall rules.`));
      }, 8000);
      ami.on('error', (err) => {
        clearTimeout(timeout);
        try { ami.disconnect(); } catch (_) { }
        reject(err);
      });
      ami.on('connect', () => {
        clearTimeout(timeout);
        ami.disconnect();
        resolve();
      });
      ami.keepConnected();
    });
    res.json({ success: true, message: `✅ Successfully connected to Issabel AMI at ${host}:${port}` });
  } catch (err) {
    console.error('AMI test-connection error:', err);
    res.status(500).json({ error: 'Connection failed', details: err.message });
  }
});
// ─────────────────────────────────────────────────────────────────────────────

// Role management endpoints
app.get('/api/roles', authenticateToken, async (req, res) => {
  try {
    const roles = await prisma.role.findMany({ orderBy: { name: 'asc' } });
    const formattedRoles = roles.map(role => {
      let parsedPermissions = [];
      try {
        if (typeof role.permissions === 'string') {
          parsedPermissions = JSON.parse(role.permissions || '[]');
          // Handle double-stringified cases just in case
          if (typeof parsedPermissions === 'string') {
            parsedPermissions = JSON.parse(parsedPermissions);
          }
        } else if (Array.isArray(role.permissions)) {
          parsedPermissions = role.permissions;
        } else if (role.permissions) {
          // If it's some other object, try to force it to an array
          parsedPermissions = Array.from(role.permissions);
        }
      } catch (e) {
        console.error(`Failed to parse permissions for role ${role.name}:`, role.permissions);
      }
      return {
        ...role,
        permissions: Array.isArray(parsedPermissions) ? parsedPermissions : []
      };
    });
    res.json(formattedRoles);
  } catch (error) {
    console.error('Fetch roles error:', error);
    res.status(500).json({ error: error.message || 'Server error' });
  }
});

app.post('/api/roles', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const role = await prisma.role.create({
      data: {
        name: req.body.name,
        description: req.body.description,
        permissions: JSON.stringify(Array.isArray(req.body.permissions) ? req.body.permissions : []),
      },
    });
    res.status(201).json(role);
  } catch (error) {
    console.error('Create role error:', error);
    res.status(500).json({ error: error.message || 'Failed to create role' });
  }
});

app.put('/api/roles/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const data = {
      name: req.body.name,
      description: req.body.description,
      permissions: JSON.stringify(Array.isArray(req.body.permissions) ? req.body.permissions : []),
    };
    const role = await prisma.role.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    res.json(role);
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({ error: error.message || 'Failed to update role' });
  }
});

app.delete('/api/roles/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    await prisma.role.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete role error:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  }
});

// Public endpoints for master data (needed for registration forms)
app.get("/api/public/programs", async (req, res) => {
  try {
    res.json(await prisma.studyProgram.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }));
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch programs" });
  }
});

app.get("/api/public/intakes", async (req, res) => {
  try {
    res.json(await prisma.intake.findMany({ orderBy: { name: 'asc' } }));
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch intakes" });
  }
});

// Level Management
app.get("/api/levels", authenticateToken, async (req, res) => {
  try {
    res.json(await prisma.level.findMany({ orderBy: { name: 'asc' } }));
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch levels" });
  }
});

app.post("/api/levels", authenticateToken, async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    const created = await prisma.level.create({ data });
    await logActivity(req.user, req.ip, "CREATE", "level", created.id.toString(), `Created level ${created.name}`);
    res.json(created);
  } catch (e) {
    res.status(500).json({ error: "Failed to create level", details: e.message });
  }
});

app.put("/api/levels/:id", authenticateToken, async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    const updated = await prisma.level.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    await logActivity(req.user, req.ip, "UPDATE", "level", req.params.id, `Updated level ${updated.name}`);
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update level" });
  }
});

app.delete("/api/levels/:id", authenticateToken, async (req, res) => {
  try {
    await prisma.level.delete({ where: { id: parseInt(req.params.id) } });
    await logActivity(req.user, req.ip, "DELETE", "level", req.params.id, "Deleted level");
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete level" });
  }
});

// Generic CRUD endpoints for Master Data
["programs", "zones", "intakes"].forEach((entity) => {
  const modelName =
    entity === "programs" ? "studyProgram" : (entity === "levels" ? "level" : entity.slice(0, -1));

  app.get(`/api/${entity}`, authenticateToken, async (req, res) => {
    try {
      const options = {};
      if (entity === "programs") {
        options.include = { level: true };
        options.orderBy = [
          { sortOrder: 'asc' },
          { id: 'asc' }
        ];
        if (req.query.all !== 'true') {
          options.where = { isActive: true };
        }
      }
      res.json(await prisma[modelName].findMany(options));
    } catch (e) {
      console.error(`Error fetching ${modelName}:`, e);
      res.status(500).json({ error: "Failed to fetch" });
    }
  });

  app.post(`/api/${entity}`, authenticateToken, async (req, res) => {
    try {
      const data = { ...req.body };
      delete data.id;
      if (data.startDate) data.startDate = new Date(data.startDate);
      if (data.endDate) data.endDate = new Date(data.endDate);
      if (data.levelId) data.levelId = parseInt(data.levelId);
      if (data.sortOrder !== undefined) data.sortOrder = parseInt(data.sortOrder) || 0;

      const created = await prisma[modelName].create({ data });
      await logActivity(req.user, req.ip, "CREATE", modelName, created.id.toString(), `Created ${modelName}`);
      res.json(created);
    } catch (e) {
      console.error(`Error creating ${modelName}:`, e);
      res.status(500).json({ error: "Failed to create", details: e.message });
    }
  });

  app.put(`/api/${entity}/:id`, authenticateToken, async (req, res) => {
    try {
      const data = { ...req.body };
      delete data.id;

      // Clean up fields that Prisma doesn't expect in a direct update
      if (data.startDate) data.startDate = new Date(data.startDate);
      if (data.endDate) data.endDate = new Date(data.endDate);
      if (data.levelId) data.levelId = parseInt(data.levelId);

      // Remove relation objects and helper keys from GenericCrud
      const keysToDelete = ['level', 'zone', 'intake', 'students', 'visits', 'calls', 'heads'];
      keysToDelete.forEach(key => delete data[key]);

      const updated = await prisma[modelName].update({
        where: { id: parseInt(req.params.id) },
        data,
      });
      await logActivity(req.user, req.ip, "UPDATE", modelName, req.params.id, `Updated ${modelName} ${updated.name || ''}`);
      res.json(updated);
    } catch (e) {
      console.error(`Error updating ${modelName}:`, e);
      res.status(500).json({
        error: "Failed to update",
        details: e.message.includes("Foreign key") ? "This item is in use and cannot be modified this way." : e.message
      });
    }
  });

  app.delete(`/api/${entity}/:id`, authenticateToken, async (req, res) => {
    try {
      const deleted = await prisma[modelName].delete({
        where: { id: parseInt(req.params.id) },
      });
      await logActivity(req.user, req.ip, "DELETE", modelName, req.params.id, `Deleted ${modelName}`);
      res.json({ success: true });
    } catch (e) {
      console.error(`Error deleting ${modelName}:`, e);
      let errorMsg = "Failed to delete.";
      if (e.code === 'P2003') {
        errorMsg = "Cannot delete this item because it is currently linked to students or other records.";
      }
      res.status(400).json({ error: errorMsg, details: e.message });
    }
  });
});

// Activity Logs Endpoint
app.get('/api/activity-logs', authenticateToken, async (req, res) => {
  try {
    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200 // limit to last 200 for now
    });
    res.json(logs);
  } catch (err) {
    console.error("Error fetching activity logs:", err);
    res.status(500).json({ error: "Failed to fetch activity logs" });
  }
});

// ==========================================
// FEATURE 1: Notifications - Upcoming Follow-ups
// ==========================================

app.get('/api/notifications/upcoming-followups', authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const in90min = new Date(now.getTime() + 90 * 60 * 1000);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const isAdmin = isAdminRole(req);
    const isCallCenter = isCallCenterRole(req);
    const isCounselor = isCounselorRole(req);

    // Build query conditions
    const upcomingWhere = { nextFollowUpDate: { gte: now, lte: in90min }, isDeleted: false };
    const overdueWhere = { nextFollowUpDate: { lt: now }, isDeleted: false };
    const visitWhere = { plannedVisitDate: { gte: todayStart, lte: todayEnd }, isDeleted: false };

    if (isCallCenter) {
      upcomingWhere.assignedCallCenter = req.user.fullName;
      overdueWhere.assignedCallCenter = req.user.fullName;
    }

    if (isCounselor && !isAdmin) {
      visitWhere.councelorName = req.user.fullName;
    }

    // Run queries in parallel
    const [upcomingStudents, overdueStudents, visitingToday, hotLeads] = await Promise.all([
      prisma.student.findMany({
        where: upcomingWhere,
        select: { studentNumber: true, fullName: true, phoneNumber: true, nextFollowUpDate: true, assignedCallCenter: true },
        orderBy: { nextFollowUpDate: 'asc' },
        take: 20
      }),
      prisma.student.findMany({
        where: overdueWhere,
        select: { studentNumber: true, fullName: true, phoneNumber: true, nextFollowUpDate: true, assignedCallCenter: true },
        orderBy: { nextFollowUpDate: 'desc' },
        take: 10
      }),
      (isCounselor || isAdmin) ? prisma.student.findMany({
        where: visitWhere,
        select: { studentNumber: true, fullName: true, phoneNumber: true, plannedVisitDate: true, councelorName: true },
        orderBy: { plannedVisitDate: 'asc' }
      }) : Promise.resolve([]),
      isAdmin ? prisma.student.findMany({
        where: { leadTier: "Hot", updatedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, isDeleted: false },
        select: { studentNumber: true, fullName: true, phoneNumber: true, councelorName: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 10
      }) : Promise.resolve([])
    ]);

    // Reassign requests — only for admins (unread = last 7 days)
    let reassignRequests = [];
    if (isAdmin) {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      reassignRequests = await prisma.activityLog.findMany({
        where: {
          action: 'REASSIGN_REQUEST',
          createdAt: { gte: sevenDaysAgo }
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      });
    }

    res.json({
      upcoming: upcomingStudents,
      overdue: overdueStudents,
      visitingToday: visitingToday,
      hotLeads: hotLeads,
      reassignRequests
    });
  } catch (error) {
    console.error("Followup Notification Error:", error);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

// ==========================================
// FEATURE 2: Lead Scoring
// ==========================================

// Helper: compute score from calls/visits and return tier
async function computeLeadScore(studentNumber) {
  const calls = await prisma.callCenterCall.findMany({ where: { studentNumber: parseInt(studentNumber) } });
  const visits = await prisma.studentVisit.findMany({ where: { studentNumber: parseInt(studentNumber) } });
  const student = await prisma.student.findUnique({ where: { studentNumber: parseInt(studentNumber) }, select: { nextFollowUpDate: true } });

  let score = 40; // base
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  for (const c of calls) {
    const status = (c.callStatus || '').toLowerCase();
    if (status.includes('interested') || status.includes('answered')) score += 15;
    else if (status.includes('no answer') || status.includes('busy')) score -= 5;
    else if (status.includes('follow')) score += 5;
  }

  for (const v of visits) {
    const status = (v.visitStatus || '').toLowerCase();
    if (status.includes('completed') || status.includes('visited')) score += 30;
    else if (status.includes('scheduled')) score += 20;
  }

  if (student?.nextFollowUpDate) score += 10;

  // Penalty: no contact in 7 days
  const lastCall = calls.sort((a, b) => new Date(b.callDate) - new Date(a.callDate))[0];
  if (lastCall && new Date(lastCall.callDate) < sevenDaysAgo) score -= 20;
  if (!lastCall) score -= 10;

  score = Math.max(0, Math.min(100, score));
  const tier = score >= 70 ? 'Hot' : score >= 40 ? 'Warm' : 'Cold';

  return { score, tier };
}

app.post('/api/lead-score/:studentNumber/recalculate', authenticateToken, async (req, res) => {
  try {
    const { studentNumber } = req.params;
    const { score, tier } = await computeLeadScore(studentNumber);
    await prisma.student.update({
      where: { studentNumber: parseInt(studentNumber) },
      data: { leadScore: score, leadTier: tier }
    });
    res.json({ score, tier });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to recalculate score' });
  }
});

// ==========================================
// FEATURE 3: Agent Leaderboard
// ==========================================

app.get('/api/leaderboard', authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfDay); startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Run queries in parallel
    const [allCalls, allVisits, admissions] = await Promise.all([
      prisma.callCenterCall.findMany({
        where: { callDate: { gte: startOfMonth } },
        select: { agentName: true, callDate: true, callStatus: true }
      }),
      prisma.studentVisit.findMany({
        select: { addedBy: true, visitDate: true, visitStatus: true }
      }),
      prisma.student.groupBy({
        by: ['assignedCallCenter'],
        _count: { studentNumber: true },
        where: { OR: [{ isAdmitted: true }, { zone: { name: 'Admitted' } }] }
      })
    ]);

    // Build agent map
    const agentMap = {};
    const ensure = (name) => {
      if (!name) return;
      const lower = name.toLowerCase().trim();
      // Filter out generic/placeholder names
      if (['self', 'any', 'admin', 'test', 'unknown', 'self (public form)'].includes(lower) || lower.includes('public form')) return;
      if (!agentMap[name]) agentMap[name] = {
        name,
        callsToday: 0, callsWeek: 0, callsMonth: 0,
        answered: 0, notAnswered: 0, interested: 0, followUps: 0,
        visitsScheduled: 0, admissions: 0
      };
    };

    for (const c of allCalls) {
      if (!c.agentName) continue;
      ensure(c.agentName);
      const a = agentMap[c.agentName];
      const callDate = new Date(c.callDate);
      const status = (c.callStatus || '').toLowerCase();

      a.callsMonth++;
      if (callDate >= startOfDay) a.callsToday++;
      if (callDate >= startOfWeek) a.callsWeek++;

      if (status.includes('interested')) a.interested++;
      else if (status.includes('no answer') || status.includes('busy') || status.includes('not reachable')) a.notAnswered++;
      else if (status.includes('follow')) a.followUps++;
      else a.answered++;
    }

    for (const v of allVisits) {
      if (!v.addedBy) continue;
      ensure(v.addedBy);
      if (agentMap[v.addedBy]) {
        agentMap[v.addedBy].visitsScheduled++;
      }
    }

    for (const r of admissions) {
      if (!r.assignedCallCenter) continue;
      ensure(r.assignedCallCenter);
      if (agentMap[r.assignedCallCenter]) {
        agentMap[r.assignedCallCenter].admissions = r._count.studentNumber;
      }
    }

    const leaderboard = Object.values(agentMap)
      .map(a => ({
        ...a,
        score: a.callsWeek * 2 + a.interested * 8 + a.visitsScheduled * 5 + a.admissions * 10,
        answerRate: a.callsMonth > 0 ? Math.round(((a.callsMonth - a.notAnswered) / a.callsMonth) * 100) : 0
      }))
      .sort((a, b) => b.score - a.score);

    res.json(leaderboard);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// ==========================================
// Agent / Counselor Leaderboard
// ==========================================

app.get('/api/leaderboard/agents', authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Run queries in parallel
    const [allVisits, admitted, newLeads, hotLeads] = await Promise.all([
      prisma.studentVisit.findMany({
        where: { visitDate: { gte: startOfMonth } },
        select: { addedBy: true, visitStatus: true }
      }),
      prisma.student.groupBy({
        by: ['councelorName'], _count: { studentNumber: true }, where: { OR: [{ isAdmitted: true }, { zone: { name: 'Admitted' } }] }
      }),
      prisma.student.groupBy({
        by: ['councelorName'], _count: { studentNumber: true }
      }),
      prisma.student.groupBy({
        by: ['councelorName'], _count: { studentNumber: true }, where: { OR: [{ leadTier: 'Hot' }, { zone: { name: 'Red' } }] }
      })
    ]);

    const agentMap = {};
    const ensure = (name) => {
      if (!name) return;
      const lower = name.toLowerCase().trim();
      if (['self', 'any', 'admin', 'test', 'unknown', 'self (public form)'].includes(lower) || lower.includes('public form')) return;
      if (!agentMap[name]) agentMap[name] = { name, visitsThisMonth: 0, completedVisits: 0, totalAdmitted: 0, newLeadsMonth: 0, hotLeads: 0 };
    };

    for (const v of allVisits) {
      if (!v.addedBy) continue;
      ensure(v.addedBy);
      if (agentMap[v.addedBy]) {
        agentMap[v.addedBy].visitsThisMonth++;
        const s = (v.visitStatus || '').toLowerCase();
        if (s.includes('complet') || s.includes('visited')) agentMap[v.addedBy].completedVisits++;
      }
    }
    for (const r of admitted) { if (r.councelorName) { ensure(r.councelorName); if (agentMap[r.councelorName]) agentMap[r.councelorName].totalAdmitted = r._count.studentNumber; } }
    for (const r of newLeads) { if (r.councelorName) { ensure(r.councelorName); if (agentMap[r.councelorName]) agentMap[r.councelorName].totalLeadsAllTime = r._count.studentNumber; } }
    for (const r of hotLeads) { if (r.councelorName) { ensure(r.councelorName); if (agentMap[r.councelorName]) agentMap[r.councelorName].hotLeads = r._count.studentNumber; } }

    const leaderboard = Object.values(agentMap)
      .map(a => ({
        ...a,
        score: a.visitsThisMonth * 3 + a.completedVisits * 5 + a.totalAdmitted * 15 + (a.totalLeadsAllTime || 0) * 1 + a.hotLeads * 4,
        conversionRate: a.totalLeadsAllTime > 0 ? Math.round((a.totalAdmitted / a.totalLeadsAllTime) * 100) : 0
      }))
      .sort((a, b) => b.score - a.score);

    res.json(leaderboard);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch agent leaderboard' });
  }
});

// FEATURE 4: Kanban Pipeline
// ==========================================


app.get('/api/pipeline/students', authenticateToken, async (req, res) => {
  try {
    const normalizedRole = req.user.role?.trim().toLowerCase();
    const where = { isDeleted: false };

    // Force pipeline to only show leads assigned to the user
    where.OR = [
      { agentSourceDetails: req.user.fullName },
      { councelorName: req.user.fullName },
      { assignedCallCenter: req.user.fullName }
    ];

    const students = await prisma.student.findMany({
      where,
      select: {
        studentNumber: true,
        fullName: true,
        phoneNumber: true,
        pipelineStage: true,
        leadTier: true,
        leadScore: true,
        studyProgram: { select: { name: true } },
        assignedCallCenter: true,
        councelorName: true,
        nextFollowUpDate: true,
        zone: { select: { name: true } },
        _count: { select: { calls: true } }
      },
      orderBy: { entryDate: 'desc' }
    });

    const stages = ['New', 'Contacted', 'Interested', 'VisitScheduled', 'Admitted'];
    const grouped = {};
    for (const s of stages) grouped[s] = [];
    for (const student of students) {
      const stage = student.pipelineStage || 'New';
      if (!grouped[stage]) grouped[stage] = [];
      grouped[stage].push(student);
    }
    res.json(grouped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch pipeline' });
  }
});

app.patch('/api/pipeline/students/:id/stage', authenticateToken, async (req, res) => {
  try {
    const { stage } = req.body;
    const validStages = ['New', 'Contacted', 'Interested', 'VisitScheduled', 'Admitted'];
    if (!validStages.includes(stage)) return res.status(400).json({ error: 'Invalid stage' });

    const normalizedRole = req.user.role?.trim().toLowerCase();
    const studentId = parseInt(req.params.id);

    // Permission Check: Admin sees all, others only their own
    const checkWhere = { studentNumber: studentId };
    if (normalizedRole === 'admin') {
      // No extra filter
    } else if (normalizedRole === 'callcenter' || normalizedRole === 'call center') {
      checkWhere.assignedCallCenter = req.user.fullName;
    } else if (normalizedRole === 'agent') {
      checkWhere.agentSourceDetails = req.user.fullName;
    } else {
      checkWhere.OR = [
        { agentSourceDetails: req.user.fullName },
        { councelorName: req.user.fullName }
      ];
    }

    const existing = await prisma.student.findFirst({ where: checkWhere });
    if (!existing) return res.status(403).json({ error: 'Unauthorized to update this lead' });

    const updated = await prisma.student.update({
      where: { studentNumber: studentId },
      data: {
        pipelineStage: stage,
        isAdmitted: stage === 'Admitted',
        admissionDate: stage === 'Admitted' ? new Date() : existing.admissionDate
      }
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update stage' });
  }
});

// ==========================================
// FEATURE 5: Email Campaigns (SMTP)
// ==========================================

app.get('/api/email/settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const keys = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from_name', 'auto_send_welcome_email'];
    const settings = await prisma.systemSetting.findMany({ where: { key: { in: keys } } });
    const result = keys.reduce((acc, key) => {
      acc[key] = settings.find(s => s.key === key)?.value || (key === 'auto_send_welcome_email' ? 'false' : '');
      return acc;
    }, {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load email settings' });
  }
});

app.post('/api/email/settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const data = req.body;
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        await prisma.systemSetting.upsert({
          where: { key },
          update: { value: String(value) },
          create: { key, value: String(value) }
        });
      }
    }
    res.json({ success: true, message: 'Email settings saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save email settings' });
  }
});

app.post('/api/email/send', authenticateToken, async (req, res) => {
  const { studentNumber, subject, body, includeBrochure } = req.body;
  if (!studentNumber || !subject || !body) return res.status(400).json({ error: 'studentNumber, subject, and body are required' });
  try {
    const student = await prisma.student.findUnique({
      where: { studentNumber: parseInt(studentNumber) },
      include: { studyProgram: true }
    });
    if (!student?.email) return res.status(404).json({ error: 'Student or email not found' });

    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from_name'] } }
    });
    const cfg = settings.reduce((a, s) => { a[s.key] = s.value; return a; }, {});

    if (!cfg.smtp_host || !cfg.smtp_user || !cfg.smtp_pass) {
      return res.status(400).json({ error: 'SMTP not configured. Go to Email Settings.' });
    }

    let nodemailer;
    try { nodemailer = require('nodemailer'); } catch (e) { nodemailer = null; }

    if (!nodemailer) {
      return res.status(500).json({ error: 'nodemailer not installed.' });
    }

    const transporter = nodemailer.createTransport({
      host: cfg.smtp_host,
      port: parseInt(cfg.smtp_port) || 587,
      secure: parseInt(cfg.smtp_port) === 465,
      auth: { user: cfg.smtp_user, pass: cfg.smtp_pass },
      tls: { rejectUnauthorized: false }
    });

    const attachments = [];
    if (includeBrochure && student.studyProgram?.brochureUrl) {
      const brochurePath = path.join(__dirname, student.studyProgram.brochureUrl);
      if (fs.existsSync(brochurePath)) {
        attachments.push({
          filename: `${student.studyProgram.name}_Brochure${path.extname(brochurePath)}`,
          path: brochurePath
        });
      }
    }

    await transporter.sendMail({
      from: `"${cfg.smtp_from_name || 'LMS'}" <${cfg.smtp_user}>`,
      to: student.email,
      subject,
      html: body,
      attachments
    });

    // Log it
    const timestamp = new Date().toLocaleString();
    const note = `[${timestamp}] 📧 Email sent by ${req.user.fullName}: "${subject}"`;
    await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: { callCenterCallDetails: student.callCenterCallDetails ? `${note}\n${student.callCenterCallDetails}` : note }
    });

    res.json({ success: true, message: 'Email sent successfully!' });
  } catch (err) {
    console.error('Email Error:', err);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

// ==========================================
// FEATURE 6: Public Appointment Booking
// ==========================================

app.get('/api/booking/:username/info', async (req, res) => {
  try {
    const user = await prisma.user.findFirst({
      where: { username: req.params.username, isActive: true },
      select: { id: true, fullName: true, role: true }
    });
    if (!user) return res.status(404).json({ error: 'Counselor not found' });

    const programs = await prisma.studyProgram.findMany({ select: { id: true, name: true } });
    res.json({ counselor: user, programs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load booking info' });
  }
});

app.post('/api/booking/:username/confirm', async (req, res) => {
  const { fullName, email, phoneNumber, programId, preferredDate, notes } = req.body;
  if (!fullName || !phoneNumber || !preferredDate) {
    return res.status(400).json({ error: 'Name, phone, and date are required' });
  }
  try {
    const counselor = await prisma.user.findFirst({ where: { username: req.params.username } });
    if (!counselor) return res.status(404).json({ error: 'Counselor not found' });

    // Find or create student
    let student = await prisma.student.findFirst({ where: { phoneNumber } });
    if (!student) {
      const defaultProgram = programId
        ? await prisma.studyProgram.findUnique({ where: { id: parseInt(programId) } })
        : await prisma.studyProgram.findFirst();
      const defaultZone = await prisma.zone.findFirst();
      const defaultIntake = await prisma.intake.findFirst();

      if (!defaultProgram || !defaultZone || !defaultIntake) {
        return res.status(500).json({ error: 'System not fully configured (missing programs/zones/intakes)' });
      }

      student = await prisma.student.create({
        data: {
          fullName,
          email: email || `${phoneNumber}@booking.local`,
          phoneNumber,
          councelorName: counselor.fullName,
          source: 'Online Booking',
          studyProgramId: defaultProgram.id,
          zoneId: defaultZone.id,
          intakeId: defaultIntake.id,
          pipelineStage: 'VisitScheduled'
        }
      });
    }

    // Create a visit record
    await prisma.studentVisit.create({
      data: {
        studentNumber: student.studentNumber,
        visitDate: new Date(preferredDate),
        visitStatus: 'Scheduled',
        contactMethod: 'Physical Visit',
        visitRemarks: notes || 'Booked via online booking form',
        addedBy: counselor.fullName,
        visitedWith: counselor.fullName
      }
    });

    // Update student's planned visit date
    await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: { plannedVisitDate: new Date(preferredDate) }
    });

    res.json({ success: true, message: `Appointment confirmed for ${fullName} on ${new Date(preferredDate).toDateString()}!` });
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ error: 'Failed to confirm booking', details: err.message });
  }
});

// ==========================================
// WhatsApp Business API Endpoints
// ==========================================

// GET WhatsApp Settings
app.get('/api/whatsapp/settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const keys = ['whatsapp_phone_id', 'whatsapp_access_token', 'whatsapp_template_name'];
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: keys } }
    });
    const result = keys.reduce((acc, key) => {
      acc[key] = settings.find(s => s.key === key)?.value || '';
      return acc;
    }, {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch settings" });
  }
});

// POST WhatsApp Settings
app.post('/api/whatsapp/settings', authenticateToken, requireRole('admin'), async (req, res) => {
  const { whatsapp_phone_id, whatsapp_access_token, whatsapp_template_name } = req.body;
  try {
    const data = { whatsapp_phone_id, whatsapp_access_token, whatsapp_template_name };
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        await prisma.systemSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value }
        });
      }
    }
    await logActivity(req.user, req.ip, "UPDATE", "WhatsAppSettings", 0, "Updated WhatsApp API credentials");
    res.json({ success: true, message: "Settings saved successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to save settings" });
  }
});

// POST Send Location via WhatsApp
app.post('/api/whatsapp/send-location', authenticateToken, async (req, res) => {
  const { studentNumber } = req.body;
  if (!studentNumber) return res.status(400).json({ error: "studentNumber is required" });

  try {
    const student = await prisma.student.findUnique({ where: { studentNumber: parseInt(studentNumber) } });
    if (!student || !student.phoneNumber) return res.status(404).json({ error: "Student or phone number not found" });

    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: ['whatsapp_phone_id', 'whatsapp_access_token', 'whatsapp_template_name'] } }
    });

    const getConfig = (key) => settings.find(s => s.key === key)?.value;
    const phoneId = getConfig('whatsapp_phone_id');
    const token = getConfig('whatsapp_access_token');
    const templateName = getConfig('whatsapp_template_name');

    if (!phoneId || !token || !templateName) {
      return res.status(400).json({ error: "WhatsApp API is not fully configured in settings." });
    }

    // Format phone number to E.164 (Assuming 10-digit Nepal numbers need +977)
    let formattedPhone = student.phoneNumber.replace(/\D/g, '');
    if (formattedPhone.length === 10) {
      formattedPhone = `977${formattedPhone}`;
    }

    const payload = {
      messaging_product: "whatsapp",
      to: formattedPhone,
      type: "template",
      template: {
        name: templateName,
        language: { code: "en" }
      }
    };

    const response = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const responseData = await response.json();
    if (!response.ok) {
      throw new Error(responseData.error?.message || "Meta API Error");
    }

    // Log the message
    const timestamp = new Date().toLocaleString();
    const autoNote = `[${timestamp}] 💬 Sent WhatsApp location via Meta API by ${req.user.fullName}`;
    const updatedDetails = student.callCenterCallDetails ? `${autoNote}\n${student.callCenterCallDetails}` : autoNote;
    await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: { callCenterCallDetails: updatedDetails }
    });

    res.json({ success: true, message: "WhatsApp message sent successfully!", data: responseData });
  } catch (err) {
    console.error("WhatsApp API Error:", err.message);
    res.status(500).json({
      error: "Failed to send WhatsApp message",
      details: err.message
    });
  }
});

// POST Send Custom Message via WhatsApp
app.post('/api/whatsapp/send-custom', authenticateToken, async (req, res) => {
  const { studentNumber, message } = req.body;
  if (!studentNumber || !message) return res.status(400).json({ error: "studentNumber and message are required" });

  try {
    const student = await prisma.student.findUnique({ where: { studentNumber: parseInt(studentNumber) } });
    if (!student || !student.phoneNumber) return res.status(404).json({ error: "Student or phone number not found" });

    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: ['whatsapp_phone_id', 'whatsapp_access_token'] } }
    });

    const getConfig = (key) => settings.find(s => s.key === key)?.value;
    const phoneId = getConfig('whatsapp_phone_id');
    const token = getConfig('whatsapp_access_token');

    if (!phoneId || !token) {
      return res.status(400).json({ error: "WhatsApp API is not fully configured in settings." });
    }

    // Format phone number to E.164 (Assuming 10-digit Nepal numbers need +977)
    let formattedPhone = student.phoneNumber.replace(/\D/g, '');
    if (formattedPhone.length === 10) {
      formattedPhone = `977${formattedPhone}`;
    }

    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: formattedPhone,
      type: "text",
      text: {
        preview_url: true,
        body: message
      }
    };

    const response = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const responseData = await response.json();
    if (!response.ok) {
      throw new Error(responseData.error?.message || "Meta API Error");
    }

    // Log the message
    const timestamp = new Date().toLocaleString();
    const autoNote = `[${timestamp}] 💬 Sent WhatsApp custom msg by ${req.user.fullName}:\n"${message}"`;
    const updatedDetails = student.callCenterCallDetails ? `${autoNote}\n${student.callCenterCallDetails}` : autoNote;
    await prisma.student.update({
      where: { studentNumber: student.studentNumber },
      data: { callCenterCallDetails: updatedDetails }
    });

    res.json({ success: true, message: "WhatsApp message sent successfully!", data: responseData });
  } catch (err) {
    console.error("WhatsApp API Error:", err.message);
    res.status(500).json({
      error: "Failed to send WhatsApp message",
      details: err.message
    });
  }
});

// ── Sentiment Logs (Admin only) ──────────────────────────────────────────────
app.get("/api/calls/sentiment-logs", authenticateToken, requireRole("admin"), async (req, res) => {
  try {
    const { startDate, endDate, sentiment, agentName } = req.query;

    const where = { sentimentLabel: { not: null } };
    if (sentiment) where.sentimentLabel = sentiment;
    if (agentName) where.agentName = { contains: agentName };
    if (startDate || endDate) {
      where.callDate = {};
      if (startDate) where.callDate.gte = new Date(startDate);
      if (endDate) where.callDate.lte = new Date(new Date(endDate).setHours(23, 59, 59));
    }

    const logs = await prisma.callCenterCall.findMany({
      where,
      include: { student: { select: { fullName: true, phoneNumber: true } } },
      orderBy: { callDate: "desc" },
      take: 200,
    });

    const total = logs.length;
    const positive = logs.filter(l => l.sentimentLabel === "positive").length;
    const neutral = logs.filter(l => l.sentimentLabel === "neutral").length;
    const negative = logs.filter(l => l.sentimentLabel === "negative").length;
    const avgScore = total > 0 ? Math.round(logs.reduce((s, l) => s + (l.sentimentScore || 50), 0) / total) : 0;

    res.json({ logs, summary: { total, positive, neutral, negative, avgScore } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Program Targets CRUD
app.get("/api/program-targets", authenticateToken, async (req, res) => {
  try {
    const targets = await prisma.programTarget.findMany({
      include: { studyProgram: true },
      orderBy: [{ year: 'desc' }, { weekNumber: 'desc' }]
    });
    res.json(targets);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch targets" });
  }
});

app.post("/api/program-targets", authenticateToken, async (req, res) => {
  try {
    const { studyProgramId, targetCount, year, weekNumber } = req.body;
    const target = await prisma.programTarget.upsert({
      where: {
        studyProgramId_year_weekNumber: {
          studyProgramId: parseInt(studyProgramId),
          year: parseInt(year),
          weekNumber: parseInt(weekNumber)
        }
      },
      update: { targetCount: parseInt(targetCount) },
      create: {
        studyProgramId: parseInt(studyProgramId),
        targetCount: parseInt(targetCount),
        year: parseInt(year),
        weekNumber: parseInt(weekNumber)
      }
    });
    res.json(target);
  } catch (err) {
    res.status(500).json({ error: "Failed to save target" });
  }
});

app.delete("/api/program-targets/:id", authenticateToken, async (req, res) => {
  try {
    await prisma.programTarget.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

// Admission Performance Stats
app.get("/api/dashboard/admission-performance", authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    // Sunday-start week number calculation
    const getSundayStartWeek = (d) => {
      const date = new Date(d.getTime());
      date.setHours(0, 0, 0, 0);
      const startOfYear = new Date(date.getFullYear(), 0, 1);
      const days = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000));
      return Math.ceil((days + startOfYear.getDay() + 1) / 7);
    };

    const currentWeekNumber = getSundayStartWeek(now);
    const currentYear = now.getFullYear();

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let programWhere = {};
    if (req.user && req.user.role !== "Admin") {
      const dbUser = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { assignedPrograms: true }
      });
      if (dbUser && dbUser.assignedPrograms && dbUser.assignedPrograms.length > 0) {
        programWhere = {
          heads: { some: { id: req.user.id } }
        };
      }
    }

    const programs = await prisma.studyProgram.findMany({
      where: programWhere,
      include: {
        targets: {
          where: { year: currentYear, weekNumber: currentWeekNumber }
        }
      }
    });

    const stats = await Promise.all(programs.map(async (p) => {
      const [
        interestedToday,
        interestedWeek,
        visitedToday,
        visitedWeek,
        admittedToday,
        admittedWeek,
        admittedMonth
      ] = await Promise.all([
        prisma.student.count({ where: { studyProgramId: p.id, createdAt: { gte: startOfToday } } }),
        prisma.student.count({ where: { studyProgramId: p.id, createdAt: { gte: startOfWeek } } }),
        prisma.studentVisit.count({ where: { student: { studyProgramId: p.id }, visitDate: { gte: startOfToday } } }),
        prisma.studentVisit.count({ where: { student: { studyProgramId: p.id }, visitDate: { gte: startOfWeek } } }),
        prisma.student.count({ where: { studyProgramId: p.id, isAdmitted: true, admissionDate: { gte: startOfToday } } }),
        prisma.student.count({ where: { studyProgramId: p.id, isAdmitted: true, admissionDate: { gte: startOfWeek } } }),
        prisma.student.count({ where: { studyProgramId: p.id, isAdmitted: true, admissionDate: { gte: startOfMonth } } })
      ]);

      const target = p.targets[0]?.targetCount || 0;

      return {
        programId: p.id,
        programName: p.name,
        target,
        interestedToday,
        interestedWeek,
        visitedToday,
        visitedWeek,
        admittedToday,
        admittedWeek,
        admittedMonth
      };
    }));

    res.json({
      weekNumber: currentWeekNumber,
      year: currentYear,
      stats
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// Department Performance (Groups by Academic Level)
app.get("/api/dashboard/department-performance", authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);

    const getSundayStartWeek = (d) => {
      const date = new Date(d.getTime());
      date.setHours(0, 0, 0, 0);
      const startOfYear = new Date(date.getFullYear(), 0, 1);
      const days = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000));
      return Math.ceil((days + startOfYear.getDay() + 1) / 7);
    };

    const currentWeekNumber = getSundayStartWeek(now);
    const currentYear = now.getFullYear();
    const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - now.getDay()); startOfWeek.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const levels = await prisma.level.findMany({
      include: {
        programs: {
          include: {
            targets: { where: { year: currentYear, weekNumber: currentWeekNumber } }
          }
        }
      }
    });

    const stats = await Promise.all(levels.map(async (level) => {
      const programIds = level.programs.map(p => p.id);
      if (programIds.length === 0) {
        return {
          departmentId: level.id,
          departmentName: level.name,
          target: 0,
          interestedToday: 0,
          interestedWeek: 0,
          visitedToday: 0,
          visitedWeek: 0,
          admittedToday: 0,
          admittedWeek: 0,
          admittedMonth: 0
        };
      }
      const [
        interestedToday, interestedWeek,
        visitedToday, visitedWeek,
        admittedToday, admittedWeek, admittedMonth
      ] = await Promise.all([
        prisma.student.count({ where: { studyProgramId: { in: programIds }, createdAt: { gte: startOfToday } } }),
        prisma.student.count({ where: { studyProgramId: { in: programIds }, createdAt: { gte: startOfWeek } } }),
        prisma.studentVisit.count({ where: { student: { studyProgramId: { in: programIds } }, visitDate: { gte: startOfToday } } }),
        prisma.studentVisit.count({ where: { student: { studyProgramId: { in: programIds } }, visitDate: { gte: startOfWeek } } }),
        prisma.student.count({ where: { studyProgramId: { in: programIds }, isAdmitted: true, admissionDate: { gte: startOfToday } } }),
        prisma.student.count({ where: { studyProgramId: { in: programIds }, isAdmitted: true, admissionDate: { gte: startOfWeek } } }),
        prisma.student.count({ where: { studyProgramId: { in: programIds }, isAdmitted: true, admissionDate: { gte: startOfMonth } } })
      ]);

      const target = level.programs.reduce((acc, p) => acc + (p.targets[0]?.targetCount || 0), 0);

      return {
        departmentId: level.id,
        departmentName: level.name,
        target,
        interestedToday,
        interestedWeek,
        visitedToday,
        visitedWeek,
        admittedToday,
        admittedWeek,
        admittedMonth
      };
    }));

    res.json({
      weekNumber: currentWeekNumber,
      year: currentYear,
      stats
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// User Targets CRUD
app.get("/api/user-targets", authenticateToken, async (req, res) => {
  try {
    const targets = await prisma.userTarget.findMany({
      include: {
        user: { select: { id: true, fullName: true, role: true } },
        studyProgram: true
      },
      orderBy: [{ year: 'desc' }, { periodValue: 'desc' }]
    });
    res.json(targets);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch targets" });
  }
});

app.post("/api/user-targets", authenticateToken, async (req, res) => {
  try {
    const { userId, studyProgramId, targetCount, type, year, periodValue } = req.body;
    const target = await prisma.userTarget.upsert({
      where: {
        userId_studyProgramId_type_year_periodValue: {
          userId: parseInt(userId),
          studyProgramId: studyProgramId ? parseInt(studyProgramId) : null,
          type,
          year: parseInt(year),
          periodValue: parseInt(periodValue)
        }
      },
      update: { targetCount: parseInt(targetCount) },
      create: {
        userId: parseInt(userId),
        studyProgramId: studyProgramId ? parseInt(studyProgramId) : null,
        targetCount: parseInt(targetCount),
        type,
        year: parseInt(year),
        periodValue: parseInt(periodValue)
      }
    });
    res.json(target);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save target" });
  }
});

app.delete("/api/user-targets/:id", authenticateToken, async (req, res) => {
  try {
    await prisma.userTarget.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

// Individual Counselor Performance Stats
app.get("/api/dashboard/my-performance", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const userName = req.user.fullName;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Sunday-start week number calculation
    const getSundayStartWeek = (d) => {
      const date = new Date(d.getTime());
      date.setHours(0, 0, 0, 0);
      // Sunday is day 0. We want the week number to increment every Sunday.
      const startOfYear = new Date(date.getFullYear(), 0, 1);
      const days = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000));
      return Math.ceil((days + startOfYear.getDay() + 1) / 7);
    };

    const currentWeekNumber = getSundayStartWeek(now);

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Sets to last Sunday
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999); // Saturday end

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Run queries in parallel
    const [weeklyTarget, monthlyTarget, admittedWeek, admittedMonth, admittedTotal, programTargets] = await Promise.all([
      prisma.userTarget.findUnique({
        where: { userId_studyProgramId_type_year_periodValue: { userId, studyProgramId: null, type: 'weekly', year: currentYear, periodValue: currentWeekNumber } }
      }),
      prisma.userTarget.findUnique({
        where: { userId_studyProgramId_type_year_periodValue: { userId, studyProgramId: null, type: 'monthly', year: currentYear, periodValue: currentMonth } }
      }),
      prisma.student.count({
        where: { councelorName: userName, isAdmitted: true, admissionDate: { gte: startOfWeek } }
      }),
      prisma.student.count({
        where: { councelorName: userName, isAdmitted: true, admissionDate: { gte: startOfMonth } }
      }),
      prisma.student.count({
        where: { councelorName: userName, isAdmitted: true }
      }),
      prisma.userTarget.findMany({
        where: { userId, NOT: { studyProgramId: null }, type: 'weekly', year: currentYear, periodValue: currentWeekNumber },
        include: { studyProgram: true }
      })
    ]);

    const programStats = await Promise.all(programTargets.map(async (t) => {
      const actual = await prisma.student.count({
        where: { councelorName: userName, studyProgramId: t.studyProgramId, isAdmitted: true, admissionDate: { gte: startOfWeek } }
      });
      return {
        programName: t.studyProgram.name,
        target: t.targetCount,
        actual
      };
    }));

    res.json({
      week: { target: weeklyTarget?.targetCount || 0, actual: admittedWeek, weekNumber: currentWeekNumber },
      month: { target: monthlyTarget?.targetCount || 0, actual: admittedMonth, month: currentMonth },
      total: admittedTotal,
      programStats
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// ==========================================
// PHASE 1: Advanced Admission Pipeline API
// ==========================================

// Get all pipeline students
app.get("/api/pipeline/students", authenticateToken, async (req, res) => {
  try {
    const isCounselor = req.user.role === "Counselor" || req.user.role?.toLowerCase() === "counsellor";
    const isAdmin = req.user.role === "Admin";
    let whereClause = { zone: { name: "Green" }, isDeleted: false };
    
    if (isCounselor && !isAdmin) {
      whereClause.councelorName = req.user.fullName;
    }

    // Force pipeline to only show leads assigned to the user
    whereClause.OR = [
      { agentSourceDetails: req.user.fullName },
      { councelorName: req.user.fullName },
      { assignedCallCenter: req.user.fullName }
    ];

    const students = await prisma.student.findMany({
      where: whereClause,
      select: {
        studentNumber: true,
        fullName: true,
        phoneNumber: true,
        councelorName: true,
        pipelineStage: true,
        conversionDate: true,
        studyProgram: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" }
    });

    const grouped = {};
    students.forEach(s => {
      const stage = s.pipelineStage || "New";
      if (!grouped[stage]) grouped[stage] = [];
      grouped[stage].push(s);
    });

    res.json(grouped);
  } catch (error) {
    console.error("Pipeline GET Error:", error);
    res.status(500).json({ error: "Failed to fetch pipeline" });
  }
});

// Update pipeline stage
app.patch("/api/pipeline/students/:studentNumber/stage", authenticateToken, async (req, res) => {
  try {
    const { studentNumber } = req.params;
    const { stage } = req.body;
    
    let updateData = { pipelineStage: stage };
    if (stage === "Visa/Final" || stage === "Admitted") {
      updateData.isAdmitted = true;
      updateData.conversionDate = new Date();
      updateData.admissionDate = new Date();
    } else if (stage === "Fee Payment") {
      updateData.conversionDate = new Date();
    }

    const updated = await prisma.student.update({
      where: { studentNumber: parseInt(studentNumber) },
      data: updateData
    });
    res.json(updated);
  } catch (error) {
    console.error("Pipeline PATCH Error:", error);
    res.status(500).json({ error: "Failed to update pipeline stage" });
  }
});

// ==========================================
// SUPERVISOR API
// ==========================================

app.get("/api/supervisor/dashboard", authenticateToken, (req, res, next) => {
  if (isAdminRole(req) || isRole(req, "call center supervisor") || hasPermission(req, "widget_supervisor_command_center")) return next();
  return res.status(403).json({ error: "Access denied" });
}, async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // 1. Unassigned Leads Count
    const unassignedLeadsCount = await prisma.student.count({
      where: {
        isDeleted: false,
        assignedCallCenter: null,
      }
    });

    // 2. Fetch Call Center Staff
    const agents = await prisma.user.findMany({
      where: { 
        OR: [
          { role: { contains: "Call Center" } },
          { role: { contains: "CallCenter" } }
        ],
        isActive: true 
      },
      select: { fullName: true, lastLoginAt: true, lastActiveAt: true, isOnline: true, totalIdleMs: true }
    });
    
    // Auto-expire online status: if lastActiveAt > 3 minutes ago, mark offline
    const threeMinAgo = new Date(Date.now() - 3 * 60 * 1000);
    for (const agent of agents) {
      if (agent.isOnline && agent.lastActiveAt && agent.lastActiveAt < threeMinAgo) {
        await prisma.user.updateMany({
          where: { fullName: agent.fullName },
          data: { isOnline: false }
        });
        agent.isOnline = false;
      }
    }
    const callCenterNames = agents.map(agent => agent.fullName);

    // 3. Agent Performance (Calls, Hot Leads, Sentiment, Assigned count)
    const agentStats = await Promise.all(agents.map(async (agent) => {
      const callsToday = await prisma.callCenterCall.count({
        where: {
          agentName: agent.fullName,
          callDate: { gte: todayStart, lte: todayEnd }
        }
      });

      const hotLeads = await prisma.student.count({
        where: {
          assignedCallCenter: agent.fullName,
          zone: { name: "Green" },
          assignedAt: { gte: todayStart, lte: todayEnd }
        }
      });

      const assignedLeadsCount = await prisma.student.count({
        where: {
          assignedCallCenter: agent.fullName,
          isDeleted: false
        }
      });

      const sentiments = await prisma.callCenterCall.findMany({
        where: {
          agentName: agent.fullName,
          callDate: { gte: todayStart, lte: todayEnd },
          sentimentScore: { not: null }
        },
        select: { sentimentScore: true }
      });
      const avgSentiment = sentiments.length > 0 ? (sentiments.reduce((a, b) => a + b.sentimentScore, 0) / sentiments.length) : null;

      // Compute status
      let status = 'offline';
      if (agent.isOnline) {
        const idleMs = agent.lastActiveAt ? Date.now() - new Date(agent.lastActiveAt).getTime() : null;
        status = (idleMs !== null && idleMs < 2 * 60 * 1000) ? 'active' : 'idle';
      }

      // Active time = time since login (if online), else 0
      const activeMs = agent.isOnline && agent.lastLoginAt
        ? Date.now() - new Date(agent.lastLoginAt).getTime()
        : null;
      const idleMs = agent.lastActiveAt && agent.isOnline
        ? Date.now() - new Date(agent.lastActiveAt).getTime()
        : null;

      return {
        name: agent.fullName,
        callsToday,
        hotLeads,
        assignedLeadsCount,
        avgSentiment: avgSentiment !== null ? Math.round(avgSentiment) : '-',
        status,
        lastLoginAt: agent.lastLoginAt,
        lastActiveAt: agent.lastActiveAt,
        isOnline: agent.isOnline,
        activeMs,
        idleMs,
        totalIdleMs: agent.totalIdleMs || 0
      };
    }));

    // 4. Overall Call Volume & Sentiment — show ALL TIME + today breakdown
    const allCallsToday = await prisma.callCenterCall.findMany({
      where: { callDate: { gte: todayStart, lte: todayEnd } },
      select: { sentimentLabel: true }
    });

    // Also get all-time sentiment for a fuller picture
    const allCallsAllTime = await prisma.callCenterCall.findMany({
      where: { sentimentLabel: { not: null } },
      select: { sentimentLabel: true }
    });

    const todaySentiment = {
      positive: allCallsToday.filter(c => (c.sentimentLabel || '').toLowerCase() === 'positive').length,
      neutral: allCallsToday.filter(c => (c.sentimentLabel || '').toLowerCase() === 'neutral').length,
      negative: allCallsToday.filter(c => (c.sentimentLabel || '').toLowerCase() === 'negative').length,
      total: allCallsToday.length
    };

    const allTimeSentiment = {
      positive: allCallsAllTime.filter(c => (c.sentimentLabel || '').toLowerCase() === 'positive').length,
      neutral: allCallsAllTime.filter(c => (c.sentimentLabel || '').toLowerCase() === 'neutral').length,
      negative: allCallsAllTime.filter(c => (c.sentimentLabel || '').toLowerCase() === 'negative').length,
      total: allCallsAllTime.length
    };

    // Use today's data if available, otherwise fall back to all-time
    const sentimentBreakdown = todaySentiment.total > 0 ? todaySentiment : allTimeSentiment;

    // 5. SLA Breaches: Assigned to a Call Center staff member > 4 hours ago, no calls made yet
    const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000);
    const slaBreaches = await prisma.student.findMany({
      where: {
        isDeleted: false,
        assignedCallCenter: { in: callCenterNames },
        assignedAt: { lte: fourHoursAgo },
        calls: { none: {} } // No calls logged
      },
      select: {
        studentNumber: true,
        fullName: true,
        phoneNumber: true,
        assignedCallCenter: true,
        assignedAt: true
      },
      take: 10,
      orderBy: { assignedAt: 'asc' }
    });

    res.json({
      unassignedLeads: unassignedLeadsCount,
      agentStats: agentStats.sort((a, b) => b.callsToday - a.callsToday),
      sentimentBreakdown,
      slaBreaches
    });
  } catch (error) {
    console.error("Supervisor Dashboard Error:", error);
    res.status(500).json({ error: "Failed to fetch supervisor data" });
  }
});

app.get("/api/supervisor/agent-leads/:agentName", authenticateToken, (req, res, next) => {
  if (isAdminRole(req) || isRole(req, "call center supervisor") || hasPermission(req, "widget_supervisor_command_center")) return next();
  return res.status(403).json({ error: "Access denied" });
}, async (req, res) => {
  try {
    // Try fetching with all includes first
    let students = await prisma.student.findMany({
      where: {
        assignedCallCenter: req.params.agentName,
        isDeleted: false
      },
      include: {
        calls: true,
        studyProgram: true,
        zone: true
      },
      orderBy: { fullName: 'asc' }
    });
    res.json(students);
  } catch (error) {
    console.warn("Failed to fetch agent leads with full includes, falling back to safe fetch:", error.message);
    try {
      // Fallback: fetch without strict relationships that might be broken
      const studentsSafe = await prisma.student.findMany({
        where: {
          assignedCallCenter: req.params.agentName,
          isDeleted: false
        },
        include: { calls: true }, // calls is a one-to-many, so it shouldn't fail if empty
        orderBy: { fullName: 'asc' }
      });
      res.json(studentsSafe);
    } catch (fallbackError) {
      console.error("Safe fetch also failed:", fallbackError);
      res.status(500).json({ error: "Server error" });
    }
  }
});

// Distribute Leads Endpoint
app.post("/api/supervisor/distribute", authenticateToken, (req, res, next) => {
  if (isAdminRole(req) || isRole(req, "call center supervisor") || hasPermission(req, "widget_supervisor_command_center")) return next();
  return res.status(403).json({ error: "Access denied" });
}, async (req, res) => {
  try {
    const { count, targetAgents } = req.body;
    
    if (!targetAgents || targetAgents.length === 0) {
      return res.status(400).json({ error: "No target agents selected" });
    }

    const unassignedLeads = await prisma.student.findMany({
      where: { isDeleted: false, assignedCallCenter: null },
      select: { studentNumber: true },
      take: count || 100
    });

    if (unassignedLeads.length === 0) {
      return res.status(400).json({ error: "No unassigned leads available" });
    }

    let assignedCount = 0;
    // Round-robin distribution
    for (let i = 0; i < unassignedLeads.length; i++) {
      const lead = unassignedLeads[i];
      const agentIndex = i % targetAgents.length;
      const agentName = targetAgents[agentIndex];

      await prisma.student.update({
        where: { studentNumber: lead.studentNumber },
        data: {
          assignedCallCenter: agentName,
          assignedAt: new Date()
        }
      });
      assignedCount++;
    }

    res.json({ message: `Successfully assigned ${assignedCount} leads to ${targetAgents.length} agents.` });
  } catch (error) {
    console.error("Lead Distribution Error:", error);
    res.status(500).json({ error: "Failed to distribute leads" });
  }
});

// Reassign individual lead to different call center agent
app.post("/api/supervisor/reassign", authenticateToken, requireRole("call center supervisor", "admin"), async (req, res) => {
  try {
    const { studentNumbers, toAgent } = req.body;
    if (!studentNumbers || !studentNumbers.length || !toAgent) {
      return res.status(400).json({ error: "studentNumbers and toAgent are required" });
    }

    // Verify target agent exists
    const targetUser = await prisma.user.findFirst({
      where: { fullName: toAgent, isActive: true }
    });
    if (!targetUser) {
      return res.status(404).json({ error: "Target agent not found" });
    }

    // Update all specified students
    await prisma.student.updateMany({
      where: { studentNumber: { in: studentNumbers.map(Number) } },
      data: {
        assignedCallCenter: toAgent,
        assignedAt: new Date()
      }
    });

    // Log activity
    await logActivity(req.user, req.ip, "UPDATE", "Student", null, 
      `Supervisor reassigned ${studentNumbers.length} lead(s) to ${toAgent}`);

    res.json({ message: `Successfully reassigned ${studentNumbers.length} lead(s) to ${toAgent}` });
  } catch (error) {
    console.error("Reassign Error:", error);
    res.status(500).json({ error: "Failed to reassign leads" });
  }
});

// Get all call center agents for supervisor
app.get("/api/supervisor/callcenter-agents", authenticateToken, requireRole("call center supervisor", "admin"), async (req, res) => {
  try {
    const agents = await prisma.user.findMany({
      where: { 
        role: { in: ["Call Center", "CallCenter"] }, 
        isActive: true 
      },
      select: { fullName: true, username: true }
    });

    res.json(agents);
  } catch (error) {
    console.error("Fetch agents error:", error);
    res.status(500).json({ error: "Failed to fetch agents" });
  }
});

// ── Automated EOD Report Email ──────────────────────────────────────────────
const cron = require('node-cron');

// Run every day at 18:00 (6:00 PM) server time
cron.schedule('0 18 * * *', async () => {
  console.log("Generating automated EOD Report...");
  try {
    // Determine admin emails
    const admins = await prisma.user.findMany({
      where: { role: 'admin', isActive: true },
      select: { email: true }
    });
    const adminEmails = admins.map(a => a.email).filter(e => e);
    if (adminEmails.length === 0) {
      console.log("No active admins found to send EOD report to.");
      return;
    }

    // Since we are inside index.js, we could call a function. But to reuse the logic easily
    // without refactoring the huge route, let's fetch it internally.
    const port = process.env.PORT || 5001;
    // We can't use axios if authenticateToken is required. Let's refactor the logic.
    // Actually, I can just write a helper that does the query. 
    // I'll extract it to a standalone fetcher here because it's simpler than changing the route.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const callsToday = await prisma.callCenterCall.findMany({
      where: { callDate: { gte: today, lt: tomorrow } },
    });

    let receivedCalls = 0;
    const agentStats = {};
    const sentimentStats = { positive: 0, neutral: 0, negative: 0 };
    for (const call of callsToday) {
      const isReceived = call.callStatus && !['call not received', 'no answer', 'busy'].includes(call.callStatus.trim().toLowerCase());
      if (isReceived) receivedCalls++;
      const agent = call.agentName || 'Unknown';
      if (!agentStats[agent]) agentStats[agent] = { agent, totalCalls: 0, connectedCalls: 0 };
      agentStats[agent].totalCalls++;
      if (isReceived) agentStats[agent].connectedCalls++;
      if (call.sentimentLabel) {
        sentimentStats[call.sentimentLabel.toLowerCase()] = (sentimentStats[call.sentimentLabel.toLowerCase()] || 0) + 1;
      }
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4f46e5;">Daily Call Center Report</h2>
        <p><strong>Date:</strong> ${today.toDateString()}</p>
        
        <h3>Volume & Connectivity</h3>
        <ul>
          <li><strong>Total Calls Dialed:</strong> ${callsToday.length}</li>
          <li><strong>Connected Calls:</strong> ${receivedCalls}</li>
          <li><strong>Connection Rate:</strong> ${callsToday.length > 0 ? ((receivedCalls/callsToday.length)*100).toFixed(1) : 0}%</li>
        </ul>

        <h3>Caller Leaderboard</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
          <tr style="background: #f3f4f6;"><th>Caller</th><th>Total</th><th>Connected</th></tr>
          ${Object.values(agentStats).sort((a,b)=>b.totalCalls-a.totalCalls).map(a => 
            `<tr><td>${a.agent}</td><td>${a.totalCalls}</td><td>${a.connectedCalls}</td></tr>`
          ).join('')}
        </table>

        <h3>AI Sentiment Analysis</h3>
        <ul>
          <li style="color: green;">Positive: ${sentimentStats.positive}</li>
          <li style="color: gray;">Neutral: ${sentimentStats.neutral}</li>
          <li style="color: red;">Negative: ${sentimentStats.negative}</li>
        </ul>
        
        <p style="font-size: 12px; color: #6b7280; margin-top: 20px;">
          For comprehensive details including visit logs and lookahead lists, please log in to the Dashboard.
        </p>
      </div>
    `;

    // Assuming sendEmail is available in index.js scope
    await sendEmail(adminEmails.join(','), `EOD Call Center Report - ${today.toDateString()}`, html);
    console.log(`Automated EOD Report sent to ${adminEmails.length} admins.`);
  } catch (err) {
    console.error("Failed to send automated EOD report:", err);
  }
});



// Detect if running under IISNode (uses named pipes)
const isPipe = isNaN(PORT);

// ==============================================================================
// OMNI-CHANNEL CHAT ROUTES
// ==============================================================================

// Meta Webhook Verification
app.get('/api/webhooks/meta', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  
  // Note: in a real app, VERIFY_TOKEN should be from process.env
  const VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || 'texaslms_secret_token';

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('META WEBHOOK VERIFIED');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
});

// Meta Webhook Inbound Payload
app.post('/api/webhooks/meta', async (req, res) => {
  const body = req.body;
  if (body.object === 'page' || body.object === 'instagram') {
    body.entry.forEach(async (entry) => {
      const webhook_event = entry.messaging[0];
      const sender_psid = webhook_event.sender.id;

      if (webhook_event.message && webhook_event.message.text) {
        const text = webhook_event.message.text;
        
        try {
          let contact = await prisma.chatContact.findUnique({ where: { platformId: sender_psid } });
          if (!contact) {
             contact = await prisma.chatContact.create({
                data: { platformId: sender_psid, platform: body.object, name: 'Meta User ' + sender_psid }
             });
          }

          let conversation = await prisma.chatConversation.findFirst({
            where: { contactId: contact.id, status: 'Open' }
          });
          if (!conversation) {
            conversation = await prisma.chatConversation.create({
              data: { contactId: contact.id, status: 'Open' }
            });
          }

          const msg = await prisma.chatMessage.create({
            data: { conversationId: conversation.id, senderType: 'contact', content: text }
          });

          // Notify frontend UI
          io.emit('new_inbound_message', { message: msg, contact, conversation });

          if (conversation.botActive) {
            triggerAiAutoReply(conversation, text, io);
          }
        } catch (err) {
          console.error("Webhook processing error:", err);
        }
      }
    });
    res.status(200).send('EVENT_RECEIVED');
  } else if (body.object === 'whatsapp_business_account') {
    // WhatsApp Cloud API webhook
    try {
      if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages && body.entry[0].changes[0].value.messages[0]) {
        const messageInfo = body.entry[0].changes[0].value.messages[0];
        const contactInfo = body.entry[0].changes[0].value.contacts?.[0];
        
        if (messageInfo.type === 'text' && messageInfo.text && messageInfo.text.body) {
          const sender_phone = messageInfo.from;
          const text = messageInfo.text.body;
          const contactName = contactInfo?.profile?.name || 'WhatsApp User ' + sender_phone;

          let contact = await prisma.chatContact.findUnique({ where: { platformId: sender_phone } });
          if (!contact) {
            contact = await prisma.chatContact.create({
              data: { platformId: sender_phone, platform: 'whatsapp', name: contactName }
            });
          }

          let conversation = await prisma.chatConversation.findFirst({
            where: { contactId: contact.id, status: 'Open' }
          });
          if (!conversation) {
            conversation = await prisma.chatConversation.create({
              data: { contactId: contact.id, status: 'Open' }
            });
          }

          const msg = await prisma.chatMessage.create({
            data: { conversationId: conversation.id, senderType: 'contact', content: text }
          });

          // Notify frontend UI
          io.emit('new_inbound_message', { message: msg, contact, conversation });

          if (conversation.botActive) {
            triggerAiAutoReply(conversation, text, io);
          }
        }
      }
      res.status(200).send('EVENT_RECEIVED');
    } catch (err) {
      console.error("WhatsApp Webhook processing error:", err);
      res.sendStatus(500);
    }
  } else {
    res.sendStatus(404);
  }
});

// Fetch active conversations
app.get('/api/chat/conversations', authenticateToken, async (req, res) => {
  try {
    const convos = await prisma.chatConversation.findMany({
      include: { contact: true, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(convos);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Fetch messages for a conversation
app.get('/api/chat/conversations/:id/messages', authenticateToken, async (req, res) => {
  try {
    const messages = await prisma.chatMessage.findMany({
      where: { conversationId: parseInt(req.params.id) },
      orderBy: { createdAt: 'asc' }
    });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Agent sending a message
app.post('/api/chat/send', authenticateToken, async (req, res) => {
  const { conversationId, content } = req.body;
  try {
    const conversation = await prisma.chatConversation.findUnique({ 
      where: { id: parseInt(conversationId) },
      include: { contact: true }
    });
    if (!conversation) return res.status(404).json({ error: "Not found" });

    const msg = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        senderType: 'agent',
        senderId: req.user.id,
        content: content
      }
    });

    await prisma.chatConversation.update({
       where: { id: conversation.id },
       data: { updatedAt: new Date() }
    });

    // In a full implementation, you'd call Meta Graph API here for FB/Insta
    if (conversation.contact.platform === 'website') {
      io.emit(`web_chat_reply_${conversation.contact.platformId}`, msg);
    }

    // Broadcast to UI that message was sent
    io.emit('new_outbound_message', { message: msg, conversationId: conversation.id });

    res.json({ success: true, message: msg });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send message', details: err.message });
  }
});

// AI Agent Documents
const uploadAi = multer({ dest: 'uploads/ai/' });

app.post('/api/ai/upload', authenticateToken, uploadAi.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  try {
    const aiDoc = await uploadTrainingDocument(req.file.path, req.file.originalname);
    res.json({ success: true, aiDoc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to upload to OpenAI" });
  }
});

app.get('/api/ai/documents', authenticateToken, async (req, res) => {
  try {
    await syncDocumentStatuses();
    const docs = await prisma.aiDocument.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch docs" });
  }
});

app.delete('/api/ai/documents/:id', authenticateToken, async (req, res) => {
  try {
    const docId = parseInt(req.params.id);
    const doc = await prisma.aiDocument.findUnique({ where: { id: docId } });
    if (!doc) return res.status(404).json({ error: "Document not found" });

    if (doc.openaiFileId) {
      try {
        await deleteTrainingDocument(doc.openaiFileId);
      } catch (e) {
        console.error("OpenAI delete failed, proceeding with DB delete:", e);
      }
    }

    await prisma.aiDocument.delete({ where: { id: docId } });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

// Toggle Bot for conversation
app.post('/api/chat/conversations/:id/toggle-bot', authenticateToken, async (req, res) => {
  const { botActive } = req.body;
  try {
    await prisma.chatConversation.update({
      where: { id: parseInt(req.params.id) },
      data: { botActive }
    });
    res.json({ success: true, botActive });
  } catch (err) {
    res.status(500).json({ error: "Failed to toggle bot" });
  }
});

server
  .listen(PORT, isPipe ? undefined : "0.0.0.0", () => {
    console.log(`Server running on ${isPipe ? 'pipe ' : 'http://localhost:'}${PORT}`);
    // Trigger AI Sentiment backfill for existing logs
    backfillCallSentiment();
    
  })
  .on("error", (err) => {
    console.error("Server failed to start:", err);
  });

// GET Chatbot Settings
app.get('/api/chatbot/settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const keys = [
      'chatbot_primary_color', 'chatbot_secondary_color', 'chatbot_name',
      'chatbot_welcome_message', 'chatbot_fb_page_id', 'chatbot_fb_access_token',
      'chatbot_fb_enabled', 'chatbot_fb_page_tokens'
    ];
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: keys } }
    });
    const data = {};
    keys.forEach(k => { data[k] = ''; });
    settings.forEach(s => { data[s.key] = s.value; });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch chatbot settings" });
  }
});

// POST Chatbot Settings
app.post('/api/chatbot/settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const body = req.body;
    const keys = [
      'chatbot_primary_color', 'chatbot_secondary_color', 'chatbot_name',
      'chatbot_welcome_message', 'chatbot_fb_page_id', 'chatbot_fb_access_token',
      'chatbot_fb_enabled', 'chatbot_fb_page_tokens'
    ];
    for (const key of keys) {
      if (body[key] !== undefined) {
        await prisma.systemSetting.upsert({
          where: { key: key },
          update: { value: String(body[key]) },
          create: { key: key, value: String(body[key]) }
        });
      }
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update chatbot settings" });
  }
});

// GET Re-Engage Auto Settings
app.get('/api/chatbot/broadcast/auto-settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const keys = ['reengage_auto_enabled', 'reengage_auto_days', 'reengage_auto_message'];
    const settings = await prisma.systemSetting.findMany({ where: { key: { in: keys } } });
    const data = { reengage_auto_enabled: 'false', reengage_auto_days: '14', reengage_auto_message: '' };
    settings.forEach(s => { data[s.key] = s.value; });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch auto settings" });
  }
});

// POST Re-Engage Auto Settings
app.post('/api/chatbot/broadcast/auto-settings', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { reengage_auto_enabled, reengage_auto_days, reengage_auto_message } = req.body;
    const updates = [
      { key: 'reengage_auto_enabled', value: String(reengage_auto_enabled) },
      { key: 'reengage_auto_days', value: String(reengage_auto_days) },
      { key: 'reengage_auto_message', value: String(reengage_auto_message) }
    ];
    for (const u of updates) {
      if (u.value !== 'undefined') {
        await prisma.systemSetting.upsert({
          where: { key: u.key },
          update: { value: u.value },
          create: { key: u.key, value: u.value }
        });
      }
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to update auto settings" });
  }
});

// Automated Re-Engagement Cron Job
cron.schedule('0 9 * * *', async () => {
  console.log("Running automated re-engagement job...");
  try {
    const enabled = await prisma.systemSetting.findUnique({ where: { key: 'reengage_auto_enabled' } });
    if (!enabled || enabled.value !== 'true') return;

    const daysSetting = await prisma.systemSetting.findUnique({ where: { key: 'reengage_auto_days' } });
    const msgSetting = await prisma.systemSetting.findUnique({ where: { key: 'reengage_auto_message' } });
    
    if (!msgSetting || !msgSetting.value.trim()) return;

    const days = parseInt(daysSetting?.value || '14', 10);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const coldStudents = await prisma.student.findMany({
      where: {
        leadTier: 'Cold',
        isAdmitted: false,
      },
      include: { calls: { orderBy: { callDate: 'desc' }, take: 1 } }
    });

    let sentCount = 0;
    for (const student of coldStudents) {
      const lastCall = student.calls.length > 0 ? new Date(student.calls[0].callDate) : new Date(student.entryDate);
      if (lastCall < cutoffDate) {
         console.log(`[Re-Engage] Sending automated message to ${student.fullName} (${student.phoneNumber})`);
         await prisma.studentCall.create({
           data: {
             studentNumber: student.studentNumber,
             callDate: new Date(),
             callStatus: "Auto Message Sent",
             callRemarks: `[Auto-ReEngage]: ${msgSetting.value}`,
           }
         });
         sentCount++;
      }
    }
    console.log(`[Re-Engage] Sent auto messages to ${sentCount} cold leads.`);
  } catch (error) {
    console.error("Automated re-engagement error:", error);
  }
});
