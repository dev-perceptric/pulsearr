import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class PulseStripeCallbackDto {
  @ApiProperty({ description: 'The code Stripe sent back' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  code: string;

  @ApiProperty({ description: 'The state Stripe sent back' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  state: string;

  @ApiProperty({ description: 'The nonce this browser kept when it started' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nonce: string;
}

export class PulseStripeKeyDto {
  @ApiProperty({
    description: 'A read-only restricted key (rk_live_... or rk_test_...)',
  })
  @IsString()
  @Matches(/^rk_(live|test)_[A-Za-z0-9]{10,250}$/, {
    message: 'Use a restricted key that starts with rk_live_ or rk_test_.',
  })
  key: string;
}

/** B2: the books settings. Accounts are by role (clearing, revenue, refunds, disputes, fees, other, payout). */
export class PulseStripeBooksDto {
  @ApiProperty({
    required: false,
    description: 'Book Stripe activity into journals',
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiProperty({
    required: false,
    nullable: true,
    description: 'First day to book (YYYY-MM-DD); empty books everything',
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use a date like 2026-01-31.' })
  from?: string | null;

  @ApiProperty({
    required: false,
    description: 'Account id for each role; null puts back the default',
  })
  @IsOptional()
  @IsObject()
  accounts?: Record<string, number | null>;
}
