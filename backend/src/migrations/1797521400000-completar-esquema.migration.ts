import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * pone al dia las bases creadas por una version anterior del tpo
 * en una base nueva no cambia nada porque ya tiene todo
 */
export class CompletarEsquema1797521400000 implements MigrationInterface {
  name = 'CompletarEsquema1797521400000';

  /**
   * agrega la antiguedad si falta y deja opcional el apellido del visitante
   *
   * @param queryRunner conexion que usa typeorm para migrar
   * @returns nada
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "propiedades" ADD COLUMN IF NOT EXISTS "antiguedad" integer`);
    await queryRunner.query(`ALTER TABLE "visitas" ALTER COLUMN "apellido_visitante" DROP NOT NULL`);
  }

  /**
   * no deshace nada porque las dos cosas son parte del esquema original
   *
   * @returns nada
   */
  public async down(): Promise<void> {}
}
