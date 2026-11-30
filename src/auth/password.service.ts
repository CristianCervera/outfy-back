import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

const ROUNDS = 11;
// Hash of a random value, compared against when the email is unknown so that a
// missing account takes as long to reject as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('outfy-dummy-password', ROUNDS);

@Injectable()
export class PasswordService {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, ROUNDS);
  }

  verify(password: string, hash: string | undefined | null): Promise<boolean> {
    return bcrypt
      .compare(password, hash ?? DUMMY_HASH)
      .then((ok) => ok && !!hash);
  }
}
