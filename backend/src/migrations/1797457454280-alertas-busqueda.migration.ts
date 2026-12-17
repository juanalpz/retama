import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * agrega las alertas con sus novedades y el historial de precios
 * solo crea tablas y una columna con valor por defecto asi que no pierde datos
 */
export class AlertasBusqueda1797457454280 implements MigrationInterface {
  name = 'AlertasBusqueda1797457454280';

  /**
   * crea las tablas nuevas con sus indices y relaciones
   *
   * @param queryRunner conexion que usa typeorm para migrar
   * @returns nada
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "alertas" ("id_alerta" SERIAL NOT NULL, "nombre" character varying(100) NOT NULL, "telefono" character varying(20) NOT NULL, "codigo_seguimiento" character varying(32) NOT NULL, "operacion" character varying(20) NOT NULL, "id_tipo_propiedad" integer, "moneda" character varying(10), "precio_min" double precision, "precio_max" double precision, "zonas" character varying(100) array NOT NULL DEFAULT '{}', "ambientes_min" integer, "estado" character varying(20) NOT NULL DEFAULT 'ACTIVA', "ultima_visita" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "vigente_desde" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "fecha_creacion" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "fecha_actualizacion" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_cf98a5fe75cf84edbf9aa7bf54e" UNIQUE ("codigo_seguimiento"), CONSTRAINT "PK_5b0e0217a06d4dab329bab08b8c" PRIMARY KEY ("id_alerta"))`);
    await queryRunner.query(`CREATE INDEX "IDX_a1dda718176423799e1f23fd42" ON "alertas" ("telefono") `);
    await queryRunner.query(`CREATE TABLE "historial_precios" ("id_historial_precio" SERIAL NOT NULL, "precio_anterior" double precision NOT NULL, "precio_nuevo" double precision NOT NULL, "moneda_anterior" character varying(10) NOT NULL, "moneda" character varying(10) NOT NULL, "novedades_pendientes" boolean NOT NULL DEFAULT false, "fecha_cambio" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT clock_timestamp(), "id_propiedad" integer NOT NULL, CONSTRAINT "PK_4e6d171e4ff3729c956324bbdf0" PRIMARY KEY ("id_historial_precio"))`);
    await queryRunner.query(`CREATE INDEX "IDX_c57fdc48db48f6d5b857ca2c0b" ON "historial_precios" ("id_propiedad") `);
    await queryRunner.query(`CREATE TABLE "novedades" ("id_novedad" SERIAL NOT NULL, "tipo" character varying(30) NOT NULL, "vista" boolean NOT NULL DEFAULT false, "fecha_creacion" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id_alerta" integer NOT NULL, "id_propiedad" integer NOT NULL, "id_historial_precio" integer, CONSTRAINT "CHK_novedad_tipo" CHECK (("tipo" = 'NUEVA_PUBLICACION' AND "id_historial_precio" IS NULL) OR ("tipo" = 'BAJA_DE_PRECIO' AND "id_historial_precio" IS NOT NULL)), CONSTRAINT "PK_58e6053de781666efd4ab718021" PRIMARY KEY ("id_novedad"))`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_novedad_baja" ON "novedades" ("id_alerta", "id_historial_precio") WHERE "tipo" = 'BAJA_DE_PRECIO'`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_novedad_publicacion" ON "novedades" ("id_alerta", "id_propiedad") WHERE "tipo" = 'NUEVA_PUBLICACION'`);
    await queryRunner.query(`CREATE TABLE "alertas_tags" ("id_alerta" integer NOT NULL, "id_tag" integer NOT NULL, CONSTRAINT "PK_b856ad14eb40e3c76b9616327d8" PRIMARY KEY ("id_alerta", "id_tag"))`);
    await queryRunner.query(`CREATE INDEX "IDX_e8c260ab2a1e14029c200e691c" ON "alertas_tags" ("id_alerta") `);
    await queryRunner.query(`CREATE INDEX "IDX_1fb9765dab950829d6386b3d3d" ON "alertas_tags" ("id_tag") `);
    await queryRunner.query(`ALTER TABLE "propiedades_cambios_logs" ADD "novedades_pendientes" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "historial_precios" ADD CONSTRAINT "FK_c57fdc48db48f6d5b857ca2c0b1" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "novedades" ADD CONSTRAINT "FK_e2326b6b2da641483b86c8091b7" FOREIGN KEY ("id_alerta") REFERENCES "alertas"("id_alerta") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "novedades" ADD CONSTRAINT "FK_64c5020c7b21045fdb5de6fb947" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "novedades" ADD CONSTRAINT "FK_814d713f4ac1865c503d2f201d3" FOREIGN KEY ("id_historial_precio") REFERENCES "historial_precios"("id_historial_precio") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "alertas_tags" ADD CONSTRAINT "FK_e8c260ab2a1e14029c200e691c2" FOREIGN KEY ("id_alerta") REFERENCES "alertas"("id_alerta") ON DELETE CASCADE ON UPDATE CASCADE`);
    await queryRunner.query(`ALTER TABLE "alertas_tags" ADD CONSTRAINT "FK_1fb9765dab950829d6386b3d3d2" FOREIGN KEY ("id_tag") REFERENCES "tags"("id_tag") ON DELETE CASCADE ON UPDATE CASCADE`);
  }

  /**
   * deshace la migracion y deja el esquema anterior
   *
   * @param queryRunner conexion que usa typeorm para migrar
   * @returns nada
   */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "alertas_tags" DROP CONSTRAINT "FK_1fb9765dab950829d6386b3d3d2"`);
    await queryRunner.query(`ALTER TABLE "alertas_tags" DROP CONSTRAINT "FK_e8c260ab2a1e14029c200e691c2"`);
    await queryRunner.query(`ALTER TABLE "novedades" DROP CONSTRAINT "FK_814d713f4ac1865c503d2f201d3"`);
    await queryRunner.query(`ALTER TABLE "novedades" DROP CONSTRAINT "FK_64c5020c7b21045fdb5de6fb947"`);
    await queryRunner.query(`ALTER TABLE "novedades" DROP CONSTRAINT "FK_e2326b6b2da641483b86c8091b7"`);
    await queryRunner.query(`ALTER TABLE "historial_precios" DROP CONSTRAINT "FK_c57fdc48db48f6d5b857ca2c0b1"`);
    await queryRunner.query(`ALTER TABLE "propiedades_cambios_logs" DROP COLUMN "novedades_pendientes"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1fb9765dab950829d6386b3d3d"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e8c260ab2a1e14029c200e691c"`);
    await queryRunner.query(`DROP TABLE "alertas_tags"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_novedad_publicacion"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_novedad_baja"`);
    await queryRunner.query(`DROP TABLE "novedades"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c57fdc48db48f6d5b857ca2c0b"`);
    await queryRunner.query(`DROP TABLE "historial_precios"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a1dda718176423799e1f23fd42"`);
    await queryRunner.query(`DROP TABLE "alertas"`);
  }
}
