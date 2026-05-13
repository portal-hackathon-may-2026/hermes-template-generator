import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { templatesRouter } from "./routes/templates";
import { errorHandler } from "./middleware/errorHandler";

dotenv.config({ path: "../.env" });

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json());

app.use("/api/templates", templatesRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
