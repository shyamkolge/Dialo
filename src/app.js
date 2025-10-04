import express from "express";
import dotevnv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

dotevnv.config();

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
const __dirname = dirname(fileURLToPath(import.meta.url));

// Set the view engine and views directory
app.set("view engine", "ejs");
app.set("views", join(__dirname, "../views"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.get("/chat", (req, res) => {
  res.render("index");
});

export default app;
