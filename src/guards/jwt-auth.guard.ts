import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      console.log(' JWT Auth xatosi:', err || 'User topilmadi');
      throw err || new UnauthorizedException('Kirish mumkin emas');
    }
    console.log(' JWT Auth muvaffaqiyatli. User:', user);
    return user;
  }
}