import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Alerta } from "./alerta.entity";
import { HistorialPrecio } from "./historial-precio.entity";
import { Property } from "./property.entity";

/**
 * aviso que recibe una alerta por una publicacion o por una baja de precio
 * los indices unicos impiden que la misma alerta reciba dos veces el mismo aviso
 */
@Entity("novedades")
@Index("UQ_novedad_publicacion", ["alerta", "property"], { unique: true, where: `"tipo" = 'NUEVA_PUBLICACION'` })
@Index("UQ_novedad_baja", ["alerta", "historialPrecio"], { unique: true, where: `"tipo" = 'BAJA_DE_PRECIO'` })
@Check("CHK_novedad_tipo", `("tipo" = 'NUEVA_PUBLICACION' AND "id_historial_precio" IS NULL) OR ("tipo" = 'BAJA_DE_PRECIO' AND "id_historial_precio" IS NOT NULL)`)
export class Novedad {
  @PrimaryGeneratedColumn({ name: 'id_novedad' })
  id!: number;

  @ManyToOne(() => Alerta, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "id_alerta" })
  alerta!: Alerta;

  @ManyToOne(() => Property, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "id_propiedad" })
  property!: Property;

  @Column({ type: "varchar", length: 30 })
  tipo!: string;

  // solo lo tienen las bajas de precio
  @ManyToOne(() => HistorialPrecio, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "id_historial_precio" })
  historialPrecio!: HistorialPrecio | null;

  @Column({ type: "boolean", default: false })
  vista!: boolean;

  @CreateDateColumn({ name: 'fecha_creacion', type: "timestamptz" })
  fechaCreacion!: Date;
}
