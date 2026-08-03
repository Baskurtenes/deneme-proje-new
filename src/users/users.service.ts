import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  userRepository: Repository<User>;
  constructor(
    @InjectRepository(User)
    userRepository: Repository<User>,
  ) {
    this.userRepository = userRepository;
  }
  findAll() {
    return this.userRepository.find();
  }
  async findOne(id: number) {
    const user = await this.userRepository.findOneBy({ id: id });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }
    return user;
  }
  create(firstName: string, lastName: string, email: string) {
    const user = this.userRepository.create({
      firstName,
      lastName,
      email,
    });
    return this.userRepository.save(user);
  }
  async update(id: number, body: UpdateUserDto) {
    const user = await this.findOne(id);
    this.userRepository.merge(user, body);
    return this.userRepository.save(user);
  }
}
