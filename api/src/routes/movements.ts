import { Prisma } from "@prisma/client";
import prisma from "../db";
import { Request, Response } from "express";
import { boolean } from "zod";

const express = require("express");

const router = express.Router();

router.get(
  "/",
  async (
    req: Request<
      {},
      {},
      {},
      { prioridad?: string; categoria?: string; completada?: string }
    >,
    res: Response
  ) => {
    const { prioridad, categoria, completada } = req.query;

    const where: Prisma.TaskWhereInput = {};
    if (typeof prioridad === "string") {
      where.prioridad = prioridad;
    }

    if (typeof categoria === "string") {
      where.categoria = categoria;
    }

    if (typeof completada === "string") {
      if (completada.toLocaleLowerCase() === "true") where.completada = true;
      if (completada.toLocaleLowerCase() === "false") where.completada = false;
    }

    const tasks = await prisma.task.findMany({ where });
    res.json(tasks);
  }
);

router.get("/stats", async (req: Request, res: Response) => {
  const tasks = await prisma.task.findMany();
  const tareas = tasks.length; //Cantidad total de tasks
  let completadas = 0;
  let incompletas = 0;
  for (const t of tasks) {
    if (t.completada === true) {
      completadas++;
    }
  }

  const pendientes = tareas - completadas;
  const datos = { tareas, completadas, pendientes };

  res.json(datos);
});

export default router;
