import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

// 本のレビュー一覧を取得
router.get(
  "/books/:bookId/reviews",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const reviews = await prisma.review.findMany({
        where: { bookId: req.params.bookId as string },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      });
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ error: "サーバーエラーが発生しました" });
    }
  }
);

// 本の平均評価を再計算する
async function updateBookRating(bookId: string) {
  const reviews = await prisma.review.findMany({
    where: { bookId },
  });

  let total = 0;
  for (const review of reviews) {
    total += review.rating;
  }
  const average = total / reviews.length;

  await prisma.book.update({
    where: { id: bookId },
    data: { rating: Math.round(average) },
  });
}

// レビューを投稿
router.post(
  "/books/:bookId/reviews",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { content, rating } = req.body;
      const bookId = req.params.bookId as string;

      if (!content || rating === undefined) {
        res.status(400).json({ error: "内容と評価は必須です" });
        return;
      }

      if (rating < 1 || rating > 5) {
        res.status(400).json({ error: "評価は1〜5の範囲で入力してください" });
        return;
      }

      const review = await prisma.review.create({
        data: {
          content,
          rating,
          bookId,
          userId: req.userId!,
        },
      });

      updateBookRating(bookId);

      res.status(201).json(review);
    } catch (error) {
      res.status(500).json({ error: "サーバーエラーが発生しました" });
    }
  }
);

// レビューを削除
router.delete(
  "/reviews/:id",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const review = await prisma.review.findUnique({
        where: { id: req.params.id as string },
      });

      if (!review) {
        res.status(404).json({ error: "レビューが見つかりません" });
        return;
      }

      if (review.userId !== req.userId) {
        res.status(403).json({ error: "他のユーザーのレビューは削除できません" });
        return;
      }

      await prisma.review.delete({ where: { id: req.params.id as string } });

      res.json({ message: "削除しました" });
    } catch (error) {
      res.status(500).json({ error: "サーバーエラーが発生しました" });
    }
  }
);

// レビューを編集
router.put(
  "/reviews/:id",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { content, rating } = req.body;

      const review = await prisma.review.update({
        where: { id: req.params.id as string },
        data: { content, rating },
      });

      res.json(review);
    } catch (error) {
      res.status(500).json({ error: "サーバーエラーが発生しました" });
    }
  }
);

export default router;
