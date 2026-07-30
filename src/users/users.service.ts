// Injectable'ı nest.js'ten getirir.
import { Injectable } from '@nestjs/common';
import { NotFoundException } from '@nestjs/common';

// Injectable bu sınıftan nesne oluşturup ihtiyaç olan yerlere verebilirsin diyor.
@Injectable()
export class UsersService {
  // Burada üstünde işlemler yapabileceğimiz bir array oluşturuyoruz.
  users = [
    {
      id: 1,
      firstName: 'Enes',
      lastName: 'Başkurt',
      email: 'enes@gmail.com',
    },
    {
      id: 2,
      firstName: 'Mehmet',
      lastName: 'Yılmaz',
      email: 'mehmet@gmail.com',
    },
    {
      id: 3,
      firstName: 'Ege',
      lastName: 'Delikanlı',
      email: 'ege@gmail.com',
    },
  ];

  // Burada yeni eleman ekleneceğinde bu Id'yi kullanacağız.
  nextId = 4;

  // Burada findAll methodu ile tüm kullanıcıları getirdik.
  findAll() {
    return this.users;
  }

  // Burada listeden istediğimiz bir kullanıcıya id'si ile erişeceğiz.
  // For..of döngüsü ve koşul ile gerekli olan id'yi buluyoruz.
  findOne(id: number) {
    for (const user of this.users) {
      if (user.id === id) {
        return user;
      }
    }

    // Kullanıcı bulunamadıysa 404 hata fırlatırız.
    throw new NotFoundException('Kullanıcı Bulunamadı');
  }

  // Burada yeni bir elemean ekleyeceğiz.
  create(firstName: string, lastName: string, email: string) {
    // Burada newUser kullanıcısını oluşturup içeriğini dolduruyoruz.
    const newUser = {
      id: this.nextId,
      firstName: firstName,
      lastName: lastName,
      email: email,
    };

    // Array'e push ile yeni bir eleman ekleyebiliriz.
    this.users.push(newUser);

    // NextId artmalı ki daha sonra yeni elemanda artsın.
    this.nextId++;

    return newUser;
  }
}
