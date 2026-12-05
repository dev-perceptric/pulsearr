import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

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
