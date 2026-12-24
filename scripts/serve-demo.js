import { fileURLToPath } from 'node:url';
import express from 'express';

const port = Number(process.env.PORT ?? 3000);
const app = express();
app.use(express.static(fileURLToPath(new URL('../dist', import.meta.url))));
app.listen(port, (err) => {
    if (err) throw err;
    console.log(`Demo is running at http://localhost:${port}`);
});
