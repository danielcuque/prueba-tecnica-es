import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString({ message: 'username debe ser texto' })
  @IsNotEmpty({ message: 'username es obligatorio' })
  @MaxLength(255, { message: 'username admite máximo 255 caracteres' })
  username!: string;

  @IsString({ message: 'password debe ser texto' })
  @IsNotEmpty({ message: 'password es obligatorio' })
  @MaxLength(255, { message: 'password admite máximo 255 caracteres' })
  password!: string;
}
