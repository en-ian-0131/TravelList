import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppException } from '../common/app-exception.js';
import { isDuplicateKeyError } from '../common/database-error.js';
import { UserEntity } from './user.entity.js';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(UserEntity) private readonly users: Repository<UserEntity>) {}

  async create(
    input: Pick<UserEntity, 'email' | 'username' | 'passwordHash'>,
  ): Promise<UserEntity> {
    try {
      return await this.users.save(this.users.create(input));
    } catch (error) {
      // 不先查詢 email 是否存在：兩個請求同時進來時，查詢都會通過。由資料庫的 unique 限制把關
      if (isDuplicateKeyError(error)) {
        const message = '這個 email 已經註冊過';
        throw new AppException(HttpStatus.CONFLICT, 'EMAIL_TAKEN', message, [
          { field: 'email', message },
        ]);
      }
      throw error;
    }
  }

  findById(id: number): Promise<UserEntity | null> {
    return this.users.findOneBy({ id });
  }

  /** 唯一會取出密碼雜湊的查詢，只供登入使用。 */
  findForLogin(email: string): Promise<UserEntity | null> {
    return this.users.findOne({
      where: { email },
      select: { id: true, email: true, username: true, passwordHash: true },
    });
  }
}
