import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @MaxLength(255, { message: 'username admite máximo 255 caracteres' })
  @IsString({ message: 'username debe ser texto' })
  @IsNotEmpty({ message: 'username es obligatorio' })
  username!: string;

  @MaxLength(255, { message: 'password admite máximo 255 caracteres' })
  @IsString({ message: 'password debe ser texto' })
  @IsNotEmpty({ message: 'password es obligatorio' })
  password!: string;
}
