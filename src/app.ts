import express from "express";
import authRoutes from "./routes/auth";
import bookRoutes from "./routes/books";
import reviewRoutes from "./routes/reviews";
import statsRoutes from "./routes/stats";

const app = express();

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api", reviewRoutes);
app.use("/api/stats", statsRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app;
