-- CreateTable
CREATE TABLE "MapLayer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "imageData" TEXT NOT NULL DEFAULT '',
    "width" INTEGER NOT NULL DEFAULT 1000,
    "height" INTEGER NOT NULL DEFAULT 700,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MapPin" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "x" REAL NOT NULL,
    "y" REAL NOT NULL,
    "label" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'location',
    "entryId" TEXT,
    "layerId" TEXT,
    CONSTRAINT "MapPin_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "Entry" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MapPin_layerId_fkey" FOREIGN KEY ("layerId") REFERENCES "MapLayer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_MapPin" ("entryId", "id", "kind", "label", "x", "y") SELECT "entryId", "id", "kind", "label", "x", "y" FROM "MapPin";
DROP TABLE "MapPin";
ALTER TABLE "new_MapPin" RENAME TO "MapPin";
CREATE UNIQUE INDEX "MapPin_entryId_key" ON "MapPin"("entryId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
