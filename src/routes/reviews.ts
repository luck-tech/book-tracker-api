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

// レビューを投稿
router.post(
  "/books/:bookId/reviews",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { content, rating } = req.body;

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
          bookId: req.params.bookId as string,
          userId: req.userId!,
        },
      });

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

export default router;
