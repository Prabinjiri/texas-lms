#!/bin/bash
set -e

# Create database user
echo ind_iaec_ho1_161 | sudo -S mysql -e "CREATE USER IF NOT EXISTS 'lms_user'@'localhost' IDENTIFIED BY 'lms_password'; GRANT ALL PRIVILEGES ON lms.* TO 'lms_user'@'localhost'; FLUSH PRIVILEGES;"

# Setup backend
mkdir -p ~/backend
tar -xzf backend.tar.gz -C ~/backend --strip-components=1
cd ~/backend
sed -i 's|DATABASE_URL=.*|DATABASE_URL="mysql://lms_user:lms_password@localhost:3306/lms"|g' .env
npm install
npx prisma generate
pm2 restart leads-api || pm2 start index.js --name "leads-api"
pm2 save

# Setup frontend
echo ind_iaec_ho1_161 | sudo -S rm -rf /var/www/html/*
echo ind_iaec_ho1_161 | sudo -S tar -xzf ~/frontend.tar.gz -C /var/www/html/

# Wait, tar -C /var/www/html/ dist will create /var/www/html/dist. I should move files out.
echo ind_iaec_ho1_161 | sudo -S mv /var/www/html/dist/* /var/www/html/ || true
echo ind_iaec_ho1_161 | sudo -S rm -rf /var/www/html/dist || true

# Setup Nginx
cat << 'NGINX_CONF' | sudo tee /etc/nginx/sites-available/default
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    root /var/www/html;
    index index.html index.htm;
    server_name _;
    location / {
        try_files $uri $uri/ /index.html;
    }
    location /api/ {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    location /uploads/ {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINX_CONF

echo ind_iaec_ho1_161 | sudo -S systemctl restart nginx
