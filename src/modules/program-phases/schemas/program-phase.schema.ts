import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { MAX_PROGRAM_LENGTH } from '../../../common/utils/program-length';

export type ProgramPhaseDocument = ProgramPhase & Document;

// Phases group the program's days into a narrative arc — defaults seeded on
// first boot are Foundation (1-3), Activation (4-7), Alignment (8-11),
// Integration (12-14) for the 14-lesson program. Admin can rename,
// re-range, or add extra phases via the admin panel.
@Schema({ timestamps: true })
export class ProgramPhase {
  @Prop({ required: true, maxlength: 60 })
  name: string;

  @Prop({ maxlength: 120 })
  subtitle: string;

  @Prop({ required: true, min: 1, max: MAX_PROGRAM_LENGTH })
  dayStart: number;

  @Prop({ required: true, min: 1, max: MAX_PROGRAM_LENGTH })
  dayEnd: number;

  // Circular landscape image displayed on the program-overview card.
  @Prop()
  imageUrl?: string;

  @Prop({ required: true, default: 0 })
  order: number;

  @Prop({ default: true })
  isActive: boolean;
}

export const ProgramPhaseSchema = SchemaFactory.createForClass(ProgramPhase);
ProgramPhaseSchema.index({ order: 1 });
