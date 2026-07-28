const fs = require('fs');
let code = fs.readFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', 'utf8');

code = code.replace(/ami\.on\('managerevent', \(evt\) => \{[\s\S]*?console\.log\("AMI EVENT:", evt\);\n      \}\n    \}\);/g, `
    ami.on('managerevent', (evt) => {
      console.log("AMI EVENT:", evt.event, evt.actionid);
      if (evt.event && evt.event.toLowerCase() === 'originateresponse') {
         console.log("ORIGINATE RESPONSE RECEIVED:", evt);
      }
    });
`);

fs.writeFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', code);
