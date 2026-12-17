import { AfterLoad, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { idToTipo } from '../utils/property-type.utils';
import { Agency } from './agency.entity';
import { PropertyPhoto } from './property-photo.entity';
import { PropertyTag } from './property-tag.entity';
import { PropertyStatusHistory } from './property-status-history.entity';
import { PropertyQuestion } from './property-question.entity';
import { Visit } from './visit.entity';

/**
 * propiedad publicada por una inmobiliaria. es la entidad central del dominio.
 * tabla "propiedades". el campo estado sigue la maquina de estados de property.schema.ts.
 */
@Entity("propiedades")
export class Property {
  @PrimaryGeneratedColumn({ name: 'id_propiedad' })
  id!: number;

  @ManyToOne(() => Agency, (agency) => agency.propiedades, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "id_inmobiliaria" })
  agency!: Agency;

  @OneToMany(() => PropertyPhoto, (photo) => photo.property)
  fotos!: PropertyPhoto[];

  @OneToMany(() => PropertyTag, (pt) => pt.property)
  tags!: PropertyTag[];

  @OneToMany(() => PropertyStatusHistory, (psh) => psh.property)
  historialEstados!: PropertyStatusHistory[];

  @OneToMany(() => PropertyQuestion, (pq) => pq.property)
  preguntas!: PropertyQuestion[];

  @OneToMany(() => Visit, (visit) => visit.property)
  visitas!: Visit[];

  @Column({ name: 'id_tipo_propiedad', type: "int", nullable: true })
  idTipoPropiedad!: number | null;

  @Column({ type: "varchar", length: 200 })
  titulo!: string;

  @Column({ type: "text", nullable: true })
  descripcion!: string | null;

  @Column({ type: "varchar", length: 20 })
  operacion!: string;

  @Column({ type: "int", nullable: true })
  ambientes!: number | null;

  @Column({ type: "int", nullable: true })
  dormitorios!: number | null;

  @Column({ type: "int", nullable: true })
  banios!: number | null;

  @Column({ name: 'superficie_cubierta_m2', type: "int", nullable: true })
  superficieCubiertaM2!: number | null;

  @Column({ name: 'superficie_total_m2', type: "int", nullable: true })
  superficieTotalM2!: number | null;

  @Column({ type: "float", nullable: true })
  precio!: number | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  moneda!: string | null;

  @Column({ name: 'direccion_linea1', type: "varchar", length: 100, nullable: true })
  direccionLinea1!: string | null;

  @Column({ name: 'barrio_zona', type: "varchar", length: 100, nullable: true })
  barrioZona!: string | null;

  // antiguedad en años, opcional
  @Column({ type: "int", nullable: true })
  antiguedad!: number | null;

  @Column({ type: "varchar", length: 30, default: "BORRADOR" })
  estado!: string;

  // nombre del tipo (CASA, DEPARTAMENTO, TERRENO, COMERCIAL). no es una columna:
  // se calcula al leer la propiedad a partir de id_tipo_propiedad, para que el
  // front reciba el nombre y no tenga que conocer los numeros internos.
  tipoPropiedad?: string | null;

  // si bajo de precio en los ultimos 30 dias y solo viene en los listados publicos
  bajoDePrecio?: boolean;

  // cantidad de alertas activas que coinciden y solo viene en el listado del vendedor
  alertasCoincidentes?: number;

  /**
   * completa tipoPropiedad con el nombre del tipo a partir de idTipoPropiedad.
   * typeorm lo ejecuta solo cada vez que lee una propiedad de la base.
   *
   * @returns nada; modifica la propia entidad
   */
  @AfterLoad()
  setTipoPropiedad(): void {
    this.tipoPropiedad = idToTipo(this.idTipoPropiedad);
  }

  @CreateDateColumn({ name: 'fecha_creacion' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  updatedAt!: Date;
}