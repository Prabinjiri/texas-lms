const fs = require('fs');
let code = fs.readFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', 'utf8');

// 1. Remove the old globalAmiClient and setupGlobalAmiListener definitions
code = code.replace(/let globalAmiClient = null;/g, `
const amiClients = {};
function getAmiClient(port, host, user, secret) {
  const key = \`\${host}:\${port}\`;
  if (!amiClients[key]) {
    console.log("Creating new AMI connection for", key);
    const AsteriskManager = require('asterisk-manager');
    const ami = new AsteriskManager(port, host, user, secret, true);
    ami.keepConnected();
    ami.on('error', (err) => console.error(\`AMI Connection Error [\${key}]:\`, err));
    
    ami.on('originateResponse', async (evt) => {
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
          console.log(\`Broadcast [\${actionId}] updated to \${status}\`);
        } catch (e) {}
      }
    });
    amiClients[key] = ami;
  }
  return amiClients[key];
}
`);

// Remove setupGlobalAmiListener entirely
code = code.replace(/\/\/ Setup Global AMI Listener for Broadcast Events[\s\S]*?console\.error\("Failed to setup global AMI listener:", e\);\n  \}\n\}/g, '');
code = code.replace(/setupGlobalAmiListener\(\);/g, '');

// 2. Replace the broadcast and originate references to globalAmiClient
code = code.replace(/let ami = globalAmiClient;[\s\S]*?ami\.keepConnected\(\);\n    \}/g, `const ami = getAmiClient(port, host, user, secret);`);
code = code.replace(/if \(\!globalAmiClient\) \{\n\s*ami\.disconnect\(\);\n\s*\}/g, '');
code = code.replace(/if \(\!globalAmiClient\) \{\n\s*setTimeout\(\(\) => \{ ami\.disconnect\(\); \}, 2000\);\n\s*\}/g, '');

fs.writeFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', code);
