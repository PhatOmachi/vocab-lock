/* Phụ đề và tiếng trích từ video thật chỉ có trên máy người viết (không đưa lên GitHub): thiếu thì bỏ qua các test cần tới */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../fixtures');
exports.skip = fs.existsSync(dir) ? false : 'không có tests/fixtures';
exports.read = (name, encoding) => fs.readFileSync(path.join(dir, name), encoding);
exports.list = (prefix) => fs.readdirSync(dir).filter((f) => f.startsWith(prefix));
