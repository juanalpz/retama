import { Column, CreateDateColumn, Entity, Index, JoinTable, ManyToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Tag } from "./tag.entity";

/**
 * busqueda guardada por un interesado sin cuenta
 * se identifica hacia afuera solo con su codigo de seguimiento
 */
@Entity("alertas")
export class Alerta {
  @PrimaryGeneratedColumn({ name: 'id_alerta' })
  id!: number;

  @Column({ type: "varchar", length: 100 })
  nombre!: string;

  // solo digitos para que el mismo numero escrito distinto cuente igual
  @Index()
  @Column({ type: "varchar", length: 20 })
  telefono!: string;

  @Column({ name: 'codigo_seguimiento', unique: true, type: "varchar", length: 32 })
  codigoSeguimiento!: string;

  @Column({ type: "varchar", length: 20 })
  operacion!: string;

  @Column({ name: 'id_tipo_propiedad', type: "int", nullable: true })
  idTipoPropiedad!: number | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  moneda!: string | null;

  @Column({ name: 'precio_min', type: "float", nullable: true })
  precioMin!: number | null;

  @Column({ name: 'precio_max', type: "float", nullable: true })
  precioMax!: number | null;

  @Column({ type: "varchar", length: 100, array: true, default: '{}' })
  zonas!: string[];

  @Column({ name: 'ambientes_min', type: "int", nullable: true })
  ambientesMin!: number | null;

  @ManyToMany(() => Tag, { onDelete: "CASCADE" })
  @JoinTable({ name: "alertas_tags", joinColumn: { name: "id_alerta" }, inverseJoinColumn: { name: "id_tag" } })
  amenities!: Tag[];

  @Column({ type: "varchar", length: 20, default: "ACTIVA" })
  estado!: string;

  @Column({ name: 'ultima_visita', type: "timestamptz", default: () => "now()" })
  ultimaVisita!: Date;

  // alta o ultima reactivacion o ultimo cambio de criterios
  // un evento anterior a esta fecha nunca le genera novedades
  @Column({ name: 'vigente_desde', type: "timestamptz", default: () => "now()" })
  vigenteDesde!: Date;

  @CreateDateColumn({ name: 'fecha_creacion', type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: "timestamptz" })
  updatedAt!: Date;
}
