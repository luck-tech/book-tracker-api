import express from "express";
import authRoutes from "./routes/auth";
import bookRoutes from "./routes/books";
import reviewRoutes from "./routes/reviews";

const app = express();

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api", reviewRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app;
