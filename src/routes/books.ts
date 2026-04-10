import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

// 自分の本一覧を取得
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const books = await prisma.book.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
    });
    res.json(books);
  } catch (error) {
    res.status(500).json({ error: "サーバーエラーが発生しました" });
  }
});

// 本を検索（全ユーザーの本から検索）
router.get(
  "/search",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const keyword = req.query.q as string;
      const status = req.query.status as string;

      const books = await prisma.book.findMany({
        where: {
          OR: [
            { title: { contains: keyword } },
            { author: { contains: keyword } },
            { note: { contains: keyword } },
          ],
          ...(status ? { status } : {}),
        },
        include: {
          user: true,
          reviews: true,
        },
        orderBy: { createdAt: "desc" },
      });

      res.json(books);
    } catch (error) {
      res.status(500).json({ error: "サーバーエラーが発生しました" });
    }
  }
);

// 本を登録
router.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { title, author } = req.body;

    if (!title || !author) {
      res.status(400).json({ error: "タイトルと著者は必須です" });
      return;
    }

    const book = await prisma.book.create({
      data: {
        title,
        author,
        userId: req.userId!,
      },
    });

    res.status(201).json(book);
  } catch (error) {
    res.status(500).json({ error: "サーバーエラーが発生しました" });
  }
});

// 本の詳細を取得
router.get("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const book = await prisma.book.findUnique({
      where: { id: req.params.id as string },
      include: { reviews: { include: { user: { select: { name: true } } } } },
    });

    if (!book) {
      res.status(404).json({ error: "本が見つかりません" });
      return;
    }

    res.json(book);
  } catch (error) {
    res.status(500).json({ error: "サーバーエラーが発生しました" });
  }
});

// 本の情報を更新
router.put("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { title, author, status, rating, note } = req.body;

    const book = await prisma.book.update({
      where: { id: req.params.id as string },
      data: { title, author, status, rating, note },
    });

    res.json(book);
  } catch (error) {
    res.status(500).json({ error: "サーバーエラーが発生しました" });
  }
});

// 本を削除
router.delete(
  "/:id",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      await prisma.book.delete({
        where: { id: req.params.id as string },
      });

      res.json({ message: "削除しました" });
    } catch (error) {
      res.status(500).json({ error: "サーバーエラーが発生しました" });
    }
  }
);

export default router;
