import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { MAX_PROGRAM_LENGTH } from '../../../common/utils/program-length';
import { Document, Types } from 'mongoose';

export type UserProgressDocument = UserProgress & Document;

@Schema({ timestamps: true })
export class UserProgress {
  // Uniqueness (and the index) is declared once via schema.index() below.
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ default: 1, min: 1, max: MAX_PROGRAM_LENGTH })
  currentDay: number;

  @Prop({ default: false })
  programStarted: boolean;

  @Prop({ default: false })
  disclaimerAccepted: boolean;

  @Prop()
  startDate: Date;

  @Prop({ type: [Number], default: [] })
  completedLessons: number[];

  @Prop({ default: 0 })
  completionPercentage: number;

  @Prop({ default: 0 })
  streakCount: number;

  @Prop()
  lastActiveDate: Date;

  @Prop()
  lastLessonCompletedDate: string; // YYYY-MM-DD in user's timezone

  @Prop({ default: false })
  dataOptIn: boolean; // MyOlyLife data sharing consent

  // Explicit "yes, the team may contact me" — distinct from dataOptIn
  // (anonymous data sharing). Drives the "Ok to contact?" column in the
  // participant dashboard. Captured in onboarding opt-in.
  @Prop({ default: false })
  okToContact: boolean;

  @Prop({ default: false })
  counterIndicationsAccepted: boolean;

  @Prop({ type: Object })
  demographics: {
    age?: string;
    sex?: string;
    weight?: string;
    chiefComplaint?: string;
    healthGoals?: string;
    currentConditions?: string;
    medications?: string;
    painAreas?: string;
  };

  // Cached running balance — TokenLedger is the source of truth.
  @Prop({ default: 0, min: 0 })
  tokenBalance: number;

  // Which restart cycle the user is on. 1 = first run, 2 = first restart.
  // Persists across day-completions; bumps when user taps "Restart to Day 1".
  @Prop({ default: 1, min: 1 })
  currentMonth: number;
}

export const UserProgressSchema = SchemaFactory.createForClass(UserProgress);
UserProgressSchema.index({ userId: 1 }, { unique: true });
