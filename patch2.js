const fs = require('fs');
let code = fs.readFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', 'utf8');

code = code.replace(/ami\.on\('originateResponse'/g, `
    ami.on('managerevent', (evt) => {
      if (evt.event === 'OriginateResponse' || (evt.actionid && evt.actionid.startsWith('broadcast_'))) {
         console.log("AMI EVENT:", evt);
      }
    });
    ami.on('originateResponse'`);

fs.writeFileSync('/Users/prabin/Desktop/leads/deployment-ready/backend_index.js', code);
