-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Task" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "prioridad" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaLimite" TEXT,
    "etiquetas" TEXT,
    "categoria" TEXT,
    "completada" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    CONSTRAINT "Task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Task" ("categoria", "createdAt", "descripcion", "etiquetas", "fechaLimite", "id", "prioridad", "titulo", "userId") SELECT "categoria", "createdAt", "descripcion", "etiquetas", "fechaLimite", "id", "prioridad", "titulo", "userId" FROM "Task";
DROP TABLE "Task";
ALTER TABLE "new_Task" RENAME TO "Task";
CREATE UNIQUE INDEX "Task_titulo_key" ON "Task"("titulo");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
