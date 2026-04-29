const bcrypt = require('bcrypt');
bcrypt.hash('admin123', 10).then(hash => console.log(hash));
const salt = bcrypt.genSaltSync(10);
bcrypt.hashSync('admin123', salt).then(salt => console.log(salt));