-- Creator:       MySQL Workbench 8.0.44/ExportSQLite Plugin 0.1.0
-- Author:        lela1
-- Caption:       New Model
-- Project:       Name of the project
-- Changed:       2025-12-08 00:34
-- Created:       2025-12-07 20:55
PRAGMA foreign_keys = OFF;


BEGIN;
CREATE TABLE "mydb"."Tip_korisnika"(
  "idTip_korisnika" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "naziv" VARCHAR(45) NOT NULL,
  "opis" VARCHAR(255),
  CONSTRAINT "naziv_UNIQUE"
    UNIQUE("naziv")
);
CREATE TABLE "mydb"."Korisnik"(
  "idKorisnik" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "ime" VARCHAR(45),
  "prezime" VARCHAR(100),
  "adresa" VARCHAR(100),
  "korime" VARCHAR(50) NOT NULL,
  "lozinka" VARCHAR(1000) NOT NULL,
  "sol" VARCHAR(100) NOT NULL,
  "email" VARCHAR(100) NOT NULL,
  "blokiran" INTEGER NOT NULL DEFAULT 0,
  "neuspjesne_prijave" INTEGER NOT NULL DEFAULT 0,
  "idTip_korisnika" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "korime_UNIQUE"
    UNIQUE("korime"),
  CONSTRAINT "email_UNIQUE"
    UNIQUE("email"),
  CONSTRAINT "fk_1"
    FOREIGN KEY("idTip_korisnika")
    REFERENCES "Tip_korisnika"("idTip_korisnika")
);
CREATE INDEX "mydb"."Korisnik.fk_1_idx" ON "Korisnik" ("idTip_korisnika");
CREATE TABLE "mydb"."Kolekcija"(
  "idKolekcija" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "naziv" VARCHAR(100) NOT NULL,
  "opis" VARCHAR(255),
  "istaknuta_slika" VARCHAR(1000),
  "javna" VARCHAR(45) NOT NULL,
  "datum_kreiranja" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "mydb"."Korisnik_kolekcija"(
  "idKorisnik" INTEGER NOT NULL,
  "idKolekcija" INTEGER NOT NULL,
  PRIMARY KEY("idKorisnik","idKolekcija"),
  CONSTRAINT "fk1"
    FOREIGN KEY("idKorisnik")
    REFERENCES "Korisnik"("idKorisnik"),
  CONSTRAINT "fk2"
    FOREIGN KEY("idKolekcija")
    REFERENCES "Kolekcija"("idKolekcija")
);
CREATE INDEX "mydb"."Korisnik_kolekcija.fk2_idx" ON "Korisnik_kolekcija" ("idKolekcija");
CREATE TABLE "mydb"."Sadrzaj"(
  "idSadrzaj" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "naziv" VARCHAR(100) NOT NULL,
  "url" VARCHAR(1000) NOT NULL,
  "izvor" VARCHAR(45) NOT NULL,
  "autor" VARCHAR(1000) NOT NULL,
  "datum_dodavanja" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "velicina" INTEGER NOT NULL,
  "tip" VARCHAR(45) NOT NULL,
  "javno" INTEGER NOT NULL,
  "idKorisnik" INTEGER NOT NULL,
  CONSTRAINT "fk1"
    FOREIGN KEY("idKorisnik")
    REFERENCES "Korisnik"("idKorisnik")
);
CREATE INDEX "mydb"."Sadrzaj.fk1_idx" ON "Sadrzaj" ("idKorisnik");
CREATE TABLE "mydb"."Kolekcija_sadrzaj"(
  "idKolekcija" INTEGER NOT NULL,
  "idSadrzaj" INTEGER NOT NULL,
  PRIMARY KEY("idKolekcija","idSadrzaj"),
  CONSTRAINT "fk1"
    FOREIGN KEY("idKolekcija")
    REFERENCES "Kolekcija"("idKolekcija"),
  CONSTRAINT "fk2"
    FOREIGN KEY("idSadrzaj")
    REFERENCES "Sadrzaj"("idSadrzaj")
);
CREATE INDEX "mydb"."Kolekcija_sadrzaj.fk2_idx" ON "Kolekcija_sadrzaj" ("idSadrzaj");
COMMIT;



