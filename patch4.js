const fs = require('fs');
let code = fs.readFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', 'utf8');

code = code.replace(/ami\.action\(\{\n\s*'Action': 'Originate',[\s\S]*?'ActionID': student\.actionId\n\s*\}, \(err, response\) => \{\n\s*if \(err\) console\.error\(\`Broadcast Originate error for \$\{fullNumber\}:\`, err\);\n\s*\}\);/g, `
      ami.action({
        'Action': 'Originate',
        'Channel': \`Local/\${fullNumber}@\${context}\`,
        'Application': 'Playback',
        'Data': \`custom/\${recordingName}\`,
        'CallerID': \`LMS Broadcast <0000>\`,
        'Async': 'yes',
        'ActionID': student.actionId
      }, (err, response) => {
        console.log(\`[BROADCAST CALLBACK] Number: \${fullNumber}, Error:\`, err, \`, Response:\`, response);
      });
`);

fs.writeFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', code);
