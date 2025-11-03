import dotenv from "dotenv";
dotenv.config();
import { Request, Response } from "express";
import prisma from "./db";
import { log } from "console";
import { id } from "zod/v4/locales";

const express = require("express");
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
import { JwtPayload } from "jsonwebtoken";
import { title } from "process";
import requireAuth from "./requireAuth";
import { get } from "http";

import rutas from "./routes/movements";

const app = express();
app.use(express.json());
app.use(cookieParser());

const JWT_SECRET = process.env.JWT_SECRET || "DEV-SECRET";
const port = process.env.PORT;

type RegisterBody = {
  email: string;
  password: string;
};

app.post(
  "/auth/register",
  async (req: Request<RegisterBody>, res: Response) => {
    const { email, password } = req.body;

    if (
      !email ||
      typeof email !== "string" ||
      !password ||
      password.length < 6
    ) {
      return res
        .status(400)
        .json({ message: "Email invalido o contrasenia < 6" });
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ message: "Email ya registrado" });

    const passwordHash: string = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { email, passwordHash },
      select: { id: true, email: true, createdAt: true },
    });

    res.status(201).json(user);
  }
);

app.post("/auth/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ message: "Credenciales invalidas" });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: "Credenciales invalidas" });

  const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });

  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  });

  res.json({
    data: { id: user.id, email: user.email },
  });
});

app.get("/auth/me", async (req: Request, res: Response) => {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: "No autenticado" });

  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    const userId = payload.sub as string | undefined;

    if (!userId) return res.status(401).json({ message: "Token invalido" });

    const me = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, createdAt: true },
    });
    if (!me) return res.status(401).json({ message: "Usuario no encontrado" });
    res.json({ data: me });
  } catch {
    res.status(401).json({ message: "Token invalido o expirado" });
  }
});

app.post("/auth/logout", async (req: Request, res: Response) => {
  res.clearCookie("token");
  res.status(204).send();
});

//---------TAKS---------

type taskType = {
  titulo: string;
  descripcion: string;
  prioridad: string;
  categoria?: string;
};

app.use("/tasks", requireAuth);

app.get("/tasks", async (req: Request, res: Response) => {
  const me = await prisma.task.findMany({
    where: { userId: req.userId },
    select: {
      id: true,
      titulo: true,
      descripcion: true,
      prioridad: true,
      categoria: true,
      completada: true,
    },
  });
  if (!me) return res.status(404).json({ message: "Notas no encontradas" });

  res.json({ data: me });
});

app.post("/tasks", async (req: Request<taskType>, res: Response) => {
  const { titulo, descripcion, prioridad, categoria } = req.body;
  if (!titulo)
    return res.status(400).json({ message: "El titulo es obligatorio" });

  const task = await prisma.task.create({
    data: {
      titulo,
      categoria,
      descripcion: descripcion || "",
      prioridad,
      user: { connect: { id: req.userId } },
    },
  });

  res.status(201).json(task);
});

app.get("/tasks/:id", async (req: Request, res: Response) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id, userId: req.userId },
    select: { titulo: true, descripcion: true, createdAt: true },
  });
  if (!task) return res.status(404).json({ message: "Task no encontrad" });

  res.json(task);
});

app.patch("/tasks/:id", async (req: Request, res: Response) => {
  const exists = await prisma.task.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!exists) return res.status(404).json({ message: "Nota no encontrada" });

  const { titulo, descripcion, prioridad, completada } = req.body;
  const task = await prisma.task.update({
    where: { id: exists.id },
    data: { titulo, descripcion, prioridad, completada },
  });

  res.json(task);
});

app.delete("/tasks/:id", async (req: Request, res: Response) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!task) return res.status(404).json({ message: "Nota no encontrada" });

  await prisma.task.delete({
    where: { id: task.id },
  });

  return res.status(204).send();
});

app.use("/api/movements", requireAuth, rutas);

app.listen(port, () => {
  console.log(`Server running on ${port}`);
});
