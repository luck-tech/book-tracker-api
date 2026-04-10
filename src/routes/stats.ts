import { Router, Request, Response } from "express";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

// 読書統計を取得
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.query.userId as string || req.userId;

    const books = await prisma.book.findMany({
      where: { userId },
      include: { reviews: true },
    });

    const totalBooks = books.length;
    const readBooks = books.filter((b) => b.status === "done").length;
    const readingBooks = books.filter((b) => b.status === "reading").length;
    const unreadBooks = books.filter((b) => b.status === "unread").length;

    // 月別の読了数を計算
    const monthlyStats: { [key: string]: number } = {};
    for (const book of books) {
      if (book.status === "done") {
        const month = book.updatedAt.toISOString().slice(0, 7); // "2024-01"
        if (monthlyStats[month]) {
          monthlyStats[month]++;
        } else {
          monthlyStats[month] = 1;
        }
      }
    }

    // 著者別の冊数
    const authorStats: { [key: string]: number } = {};
    for (const book of books) {
      if (authorStats[book.author]) {
        authorStats[book.author]++;
      } else {
        authorStats[book.author] = 1;
      }
    }

    // 平均評価を計算
    const ratedBooks = books.filter((b) => b.rating !== null);
    let avgRating = 0;
    if (ratedBooks.length > 0) {
      const sum = ratedBooks.reduce((acc, b) => acc + b.rating!, 0);
      avgRating = sum / totalBooks;
    }

    res.json({
      totalBooks,
      readBooks,
      readingBooks,
      unreadBooks,
      avgRating: Math.round(avgRating * 10) / 10,
      monthlyStats,
      authorStats,
    });
  } catch (error) {
    res.status(500).json({ error: "サーバーエラーが発生しました" });
  }
});

// ランキング（読了数が多い順）
router.get("/ranking", async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        books: true,
      },
    });

    const ranking = users
      .map((user) => ({
        userId: user.id,
        name: user.name,
        email: user.email,
        readCount: user.books.filter((b) => b.status === "done").length,
      }))
      .sort((a, b) => b.readCount - a.readCount);

    res.json(ranking);
  } catch (error) {
    res.status(500).json({ error: "サーバーエラーが発生しました" });
  }
});

export default router;
