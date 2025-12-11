import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const user = req.user;

    console.log(' AdminGuard: Request user =', user);
    console.log(' AdminGuard: User role =', user?.role);
    
    if (!user) {
      throw new ForbiddenException(`Ro'yxatdan o'tmagansiz!`);
    }

    if (user.role !== 'admin') {
      console.log(` User role: "${user.role}" admin emas`);
      throw new ForbiddenException('Siz admin emassiz!');
    }

    console.log(' User admin rolida');
    return true;
  }
}