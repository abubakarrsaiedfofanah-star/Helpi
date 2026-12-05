import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import QRCode from 'qrcode';

const terminal = createInterface({ input: stdin, output: stdout });
try {
  const seed = (await terminal.question('Paste the ADMIN_BOOTSTRAP_TOTP_SECRET seed: '))
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
  if (!/^[A-Z2-7]{32,64}$/.test(seed)) {
    throw new Error('Seed must be 32 to 64 Base32 characters (A-Z and 2-7).');
  }

  const label = encodeURIComponent('Helpi Admin:system-owner');
  const issuer = encodeURIComponent('Helpi Admin');
  const otpAuthUri = `otpauth://totp/${label}?secret=${seed}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  const output = join(tmpdir(), 'helpi-admin-authenticator-qr.png');
  await QRCode.toFile(output, otpAuthUri, {
    type: 'png',
    errorCorrectionLevel: 'M',
    margin: 4,
    width: 480,
  });
  stdout.write(`\nPrivate authenticator QR saved to:\n${output}\n`);
  stdout.write('Open this file on your computer and scan it with your Authenticator app. Do not upload or share it.\n');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not create the authenticator QR.');
  process.exitCode = 1;
} finally {
  terminal.close();
}
