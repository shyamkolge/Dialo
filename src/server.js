import connectDB from "../db/index.js";
import app from "./app.js";
import express from "express";
import { createServer } from "node:http";

const PORT = process.env.PORT || 5000;

const server = createServer(app);

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`server running at http://localhost:${PORT}`);
  });
});
