import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
const client = new S3Client({region:'auto',endpoint:`https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY}});
const types = {'.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
let count = 0;
async function copy(directory) {
  for (const item of await readdir(directory, {withFileTypes:true})) {
    const file = path.join(directory,item.name);
    if (item.isDirectory()) { await copy(file); continue; }
    const key = 'migration-public/' + path.relative('public',file).replaceAll('\\','/');
    const body = await readFile(file);
    const md5 = createHash('md5').update(body).digest('hex');
    try {
      const existing = await client.send(new HeadObjectCommand({Bucket:process.env.R2_BUCKET,Key:key}));
      if (existing.ETag !== `"${md5}"`) throw new Error('Conflicto de contenido en '+key);
    } catch (error) {
      if (error.$metadata?.httpStatusCode !== 404) throw error;
      await client.send(new PutObjectCommand({Bucket:process.env.R2_BUCKET,Key:key,Body:body,ContentType:types[path.extname(file).toLowerCase()]||'application/octet-stream',CacheControl:'public, max-age=86400',IfNoneMatch:'*'}));
    }
    const verify = await client.send(new HeadObjectCommand({Bucket:process.env.R2_BUCKET,Key:key}));
    if (verify.ETag !== `"${md5}"`) throw new Error('Verificación fallida '+key);
    count++;
  }
}
await copy('public/uploads');
console.log('Archivos copiados y verificados: '+count);
