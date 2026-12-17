import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Property } from "./property.entity";

/**
 * cambio de precio de una propiedad
 * el orden de los cambios lo da el id porque se asigna con la propiedad bloqueada
 */
@Entity("historial_precios")
export class HistorialPrecio {
  @PrimaryGeneratedColumn({ name: 'id_historial_precio' })
  id!: number;

  @Index()
  @ManyToOne(() => Property, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "id_propiedad" })
  property!: Property;

  @Column({ name: 'precio_anterior', type: "float" })
  precioAnterior!: number;

  @Column({ name: 'precio_nuevo', type: "float" })
  precioNuevo!: number;

  // moneda del precio anterior y sirve para distinguir una baja de un cambio de moneda
  @Column({ name: 'moneda_anterior', type: "varchar", length: 10 })
  monedaAnterior!: string;

  @Column({ type: "varchar", length: 10 })
  moneda!: string;

  // queda en true hasta que se generan las novedades de esta baja
  @Column({ name: 'novedades_pendientes', type: "boolean", default: false, select: false })
  novedadesPendientes!: boolean;

  @CreateDateColumn({ name: 'fecha_cambio', type: "timestamptz", default: () => "clock_timestamp()" })
  fechaCambio!: Date;
}
