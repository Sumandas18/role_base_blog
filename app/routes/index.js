const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const routePath = path.join(__dirname);

fs.readdirSync(routePath).forEach((file) => {
    // Only process .js files and ignore index.js
    if (file.endsWith('.js') && file !== 'index.js') {
        const route = require(path.join(routePath, file));
        
        // Clean naming logic: Remove "Route" and convert to lowercase
        const routeName = file
            .replace(/Route\.js$/i, '') // Remove Route.js (case insensitive)
            .replace(/\.js$/, '')      // Remove .js if "Route" wasn't there
            .toLowerCase();            // Convert to lowercase
            
        // Mount route
        router.use(`/${routeName}`, route);
        
        console.log(`Route Registered: /api/${routeName}`);
    }
});

module.exports = router;
