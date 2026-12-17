import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * crea las tablas originales del tpo
 * si la base ya existe porque la creo una version anterior no toca nada
 */
export class EsquemaBase1797457382767 implements MigrationInterface {
  name = 'EsquemaBase1797457382767';

  /**
   * crea las tablas y sus relaciones si todavia no existen
   *
   * @param queryRunner conexion que usa typeorm para migrar
   * @returns nada
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable("propiedades")) return;

    await queryRunner.query(`CREATE TABLE "usuarios" ("id_usuario" SERIAL NOT NULL, "nombre" character varying(100) NOT NULL, "apellido" character varying(100) NOT NULL, "email" character varying(150) NOT NULL, "password_hash" character varying(255) NOT NULL, "rol" character varying(20) NOT NULL, "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_446adfc18b35418aac32ae0b7b5" UNIQUE ("email"), CONSTRAINT "PK_dfe59db369749f9042499fd8107" PRIMARY KEY ("id_usuario"))`);
    await queryRunner.query(`CREATE TABLE "inmobiliarias_telefonos" ("id_telefono_inmobiliaria" SERIAL NOT NULL, "telefono" character varying(50) NOT NULL, "tipo_telefono" character varying(30), "id_inmobiliaria" integer NOT NULL, CONSTRAINT "PK_c3fb4eea72b3af620de209fcc34" PRIMARY KEY ("id_telefono_inmobiliaria"))`);
    await queryRunner.query(`CREATE TABLE "inmobiliarias_correos" ("id_correo_inmobiliaria" SERIAL NOT NULL, "correo" character varying(150) NOT NULL, "tipo_correo" character varying(30), "id_inmobiliaria" integer NOT NULL, CONSTRAINT "PK_a49838d346bbddac1673681377a" PRIMARY KEY ("id_correo_inmobiliaria"))`);
    await queryRunner.query(`CREATE TABLE "resenias_inmobiliaria" ("id_resenia" SERIAL NOT NULL, "nombre_solicitante" character varying(100) NOT NULL, "resenia" text NOT NULL, "calificacion" integer NOT NULL, "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), "id_inmobiliaria" integer NOT NULL, CONSTRAINT "PK_70fc8e98663b2b8600e6377bdb8" PRIMARY KEY ("id_resenia"))`);
    await queryRunner.query(`CREATE TABLE "inmobiliarias" ("id_inmobiliaria" SERIAL NOT NULL, "nombre_fantasia" character varying(150) NOT NULL, "descripcion" text, "logo_url" text, "direccion_linea1" character varying(200), "direccion_linea2" character varying(200), "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), "id_usuario" integer NOT NULL, CONSTRAINT "UQ_d30061021e7aa1f108360b79cef" UNIQUE ("nombre_fantasia"), CONSTRAINT "REL_4c5afc640e87cb7647e3cd6ed3" UNIQUE ("id_usuario"), CONSTRAINT "PK_c71ea1d21f54bf609f8d3239ffe" PRIMARY KEY ("id_inmobiliaria"))`);
    await queryRunner.query(`CREATE TABLE "propiedades_fotos" ("id_foto" SERIAL NOT NULL, "url" text NOT NULL, "orden" integer NOT NULL DEFAULT '0', "es_portada" boolean NOT NULL DEFAULT false, "id_propiedad" integer NOT NULL, CONSTRAINT "PK_c5704773a30e7ca8581f5915ec0" PRIMARY KEY ("id_foto"))`);
    await queryRunner.query(`CREATE TABLE "tags" ("id_tag" SERIAL NOT NULL, "tag" character varying(50) NOT NULL, CONSTRAINT "UQ_db66121dc39534bfc85341711d1" UNIQUE ("tag"), CONSTRAINT "PK_beb5f3ec19a8dbe6ce642519370" PRIMARY KEY ("id_tag"))`);
    await queryRunner.query(`CREATE TABLE "propiedades_tags" ("id_propiedad_tag" SERIAL NOT NULL, "id_propiedad" integer NOT NULL, "id_tag" integer NOT NULL, CONSTRAINT "PK_88c6365308b7494443c959edc77" PRIMARY KEY ("id_propiedad_tag"))`);
    await queryRunner.query(`CREATE TABLE "propiedades_cambios_logs" ("id_log" SERIAL NOT NULL, "estado_viejo" character varying(30) NOT NULL, "estado_nuevo" character varying(30) NOT NULL, "fecha_cambio" TIMESTAMP NOT NULL DEFAULT now(), "id_propiedad" integer NOT NULL, CONSTRAINT "PK_7e8862478a90cc8b1c18e7b740b" PRIMARY KEY ("id_log"))`);
    await queryRunner.query(`CREATE TABLE "preguntas_propiedad" ("id_pregunta" SERIAL NOT NULL, "nombre_solicitante" character varying(100) NOT NULL, "pregunta" text NOT NULL, "respuesta_vendedor" text, "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), "id_propiedad" integer NOT NULL, CONSTRAINT "PK_1fd02bd4dd1d70d079056a5b854" PRIMARY KEY ("id_pregunta"))`);
    await queryRunner.query(`CREATE TABLE "propiedades" ("id_propiedad" SERIAL NOT NULL, "id_tipo_propiedad" integer, "titulo" character varying(200) NOT NULL, "descripcion" text, "operacion" character varying(20) NOT NULL, "ambientes" integer, "dormitorios" integer, "banios" integer, "superficie_cubierta_m2" integer, "superficie_total_m2" integer, "precio" double precision, "moneda" character varying(10), "direccion_linea1" character varying(100), "barrio_zona" character varying(100), "antiguedad" integer, "estado" character varying(30) NOT NULL DEFAULT 'BORRADOR', "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT now(), "id_inmobiliaria" integer NOT NULL, CONSTRAINT "PK_8dca8e6bc6dce17d1ed01352270" PRIMARY KEY ("id_propiedad"))`);
    await queryRunner.query(`CREATE TABLE "visitas" ("id_visita" SERIAL NOT NULL, "nombre_visitante" character varying(100) NOT NULL, "apellido_visitante" character varying(100), "telefono_visitante" character varying(50), "fecha_propuesta" TIMESTAMP, "mensaje_asociado" text, "estado" character varying(30) NOT NULL DEFAULT 'PENDIENTE', "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), "id_propiedad" integer NOT NULL, CONSTRAINT "PK_a7923bf6ec3587be7346ad612c1" PRIMARY KEY ("id_visita"))`);
    await queryRunner.query(`CREATE TABLE "actividades" ("id_actividad" SERIAL NOT NULL, "tipo" character varying(30) NOT NULL, "referencia_id" integer NOT NULL, "referencia_tipo" character varying(50) NOT NULL, "mensaje" character varying(300), "leido" boolean NOT NULL DEFAULT false, "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(), "vendedor_id" integer NOT NULL, CONSTRAINT "PK_ffb82d90c49c4823faadceaea39" PRIMARY KEY ("id_actividad"))`);
    await queryRunner.query(`ALTER TABLE "inmobiliarias_telefonos" ADD CONSTRAINT "FK_00d538adcc47b7380f93bd73315" FOREIGN KEY ("id_inmobiliaria") REFERENCES "inmobiliarias"("id_inmobiliaria") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "inmobiliarias_correos" ADD CONSTRAINT "FK_84d0c3e46d955ab3ea6850e3f3c" FOREIGN KEY ("id_inmobiliaria") REFERENCES "inmobiliarias"("id_inmobiliaria") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "resenias_inmobiliaria" ADD CONSTRAINT "FK_880b3c23c2cf5d04d78d39db801" FOREIGN KEY ("id_inmobiliaria") REFERENCES "inmobiliarias"("id_inmobiliaria") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "inmobiliarias" ADD CONSTRAINT "FK_4c5afc640e87cb7647e3cd6ed3b" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "propiedades_fotos" ADD CONSTRAINT "FK_2b7c77ed74b60cd35de4de748fa" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "propiedades_tags" ADD CONSTRAINT "FK_1b2fbf308bfa4f1e915ddc228a0" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "propiedades_tags" ADD CONSTRAINT "FK_3e2ebdada71807dfd75c96d1140" FOREIGN KEY ("id_tag") REFERENCES "tags"("id_tag") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "propiedades_cambios_logs" ADD CONSTRAINT "FK_ab0ea20e853100e93615a509e20" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "preguntas_propiedad" ADD CONSTRAINT "FK_a2c6f449061e1076a65bf0228ec" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "propiedades" ADD CONSTRAINT "FK_2d41e769a9ea8fcd99e07016f33" FOREIGN KEY ("id_inmobiliaria") REFERENCES "inmobiliarias"("id_inmobiliaria") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "visitas" ADD CONSTRAINT "FK_485fd1a27adf21fdb7cb4587777" FOREIGN KEY ("id_propiedad") REFERENCES "propiedades"("id_propiedad") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "actividades" ADD CONSTRAINT "FK_dca27a901b08694542c77c200f8" FOREIGN KEY ("vendedor_id") REFERENCES "usuarios"("id_usuario") ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  /**
   * borra las tablas originales
   *
   * @param queryRunner conexion que usa typeorm para migrar
   * @returns nada
   */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "actividades" DROP CONSTRAINT "FK_dca27a901b08694542c77c200f8"`);
    await queryRunner.query(`ALTER TABLE "visitas" DROP CONSTRAINT "FK_485fd1a27adf21fdb7cb4587777"`);
    await queryRunner.query(`ALTER TABLE "propiedades" DROP CONSTRAINT "FK_2d41e769a9ea8fcd99e07016f33"`);
    await queryRunner.query(`ALTER TABLE "preguntas_propiedad" DROP CONSTRAINT "FK_a2c6f449061e1076a65bf0228ec"`);
    await queryRunner.query(`ALTER TABLE "propiedades_cambios_logs" DROP CONSTRAINT "FK_ab0ea20e853100e93615a509e20"`);
    await queryRunner.query(`ALTER TABLE "propiedades_tags" DROP CONSTRAINT "FK_3e2ebdada71807dfd75c96d1140"`);
    await queryRunner.query(`ALTER TABLE "propiedades_tags" DROP CONSTRAINT "FK_1b2fbf308bfa4f1e915ddc228a0"`);
    await queryRunner.query(`ALTER TABLE "propiedades_fotos" DROP CONSTRAINT "FK_2b7c77ed74b60cd35de4de748fa"`);
    await queryRunner.query(`ALTER TABLE "inmobiliarias" DROP CONSTRAINT "FK_4c5afc640e87cb7647e3cd6ed3b"`);
    await queryRunner.query(`ALTER TABLE "resenias_inmobiliaria" DROP CONSTRAINT "FK_880b3c23c2cf5d04d78d39db801"`);
    await queryRunner.query(`ALTER TABLE "inmobiliarias_correos" DROP CONSTRAINT "FK_84d0c3e46d955ab3ea6850e3f3c"`);
    await queryRunner.query(`ALTER TABLE "inmobiliarias_telefonos" DROP CONSTRAINT "FK_00d538adcc47b7380f93bd73315"`);
    await queryRunner.query(`DROP TABLE "actividades"`);
    await queryRunner.query(`DROP TABLE "visitas"`);
    await queryRunner.query(`DROP TABLE "propiedades"`);
    await queryRunner.query(`DROP TABLE "preguntas_propiedad"`);
    await queryRunner.query(`DROP TABLE "propiedades_cambios_logs"`);
    await queryRunner.query(`DROP TABLE "propiedades_tags"`);
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(`DROP TABLE "propiedades_fotos"`);
    await queryRunner.query(`DROP TABLE "inmobiliarias"`);
    await queryRunner.query(`DROP TABLE "resenias_inmobiliaria"`);
    await queryRunner.query(`DROP TABLE "inmobiliarias_correos"`);
    await queryRunner.query(`DROP TABLE "inmobiliarias_telefonos"`);
    await queryRunner.query(`DROP TABLE "usuarios"`);
  }
}
