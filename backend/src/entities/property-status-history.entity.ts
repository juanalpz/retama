import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Property } from "./property.entity";

/**
 * registro de un cambio de estado de una propiedad: estado anterior, nuevo y fecha.
 * tabla "propiedades_cambios_logs". es la base del reporte de tiempo en mercado.
 */
@Entity("propiedades_cambios_logs")
export class PropertyStatusHistory {
  @PrimaryGeneratedColumn({ name: 'id_log' })
  id!: number;

  @ManyToOne(() => Property, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "id_propiedad" })
  property!: Property;

  @Column({ name: 'estado_viejo', type: "varchar", length: 30 })
  estadoViejo!: string;

  @Column({ name: 'estado_nuevo', type: "varchar", length: 30 })
  estadoNuevo!: string;

  // queda en true hasta que se generan las novedades de una primera publicacion
  @Column({ name: 'novedades_pendientes', type: "boolean", default: false, select: false })
  novedadesPendientes!: boolean;

  @CreateDateColumn({ name: 'fecha_cambio' })
  fechaCambio!: Date;
}