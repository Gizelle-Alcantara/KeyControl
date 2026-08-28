import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
export class Database {
 constructor(filename){this.sqlite=new DatabaseSync(filename);this.sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');}
 migrate(directory){
  this.sqlite.exec('CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  for(const file of readdirSync(directory).filter(f=>f.endsWith('.sql')).sort()){
   if(this.sqlite.prepare('SELECT name FROM local_migrations WHERE name=?').get(file))continue;
   this.sqlite.exec('BEGIN');try{this.sqlite.exec(readFileSync(join(directory,file),'utf8'));this.sqlite.prepare('INSERT INTO local_migrations VALUES(?,?)').run(file,new Date().toISOString());this.sqlite.exec('COMMIT')}catch(e){this.sqlite.exec('ROLLBACK');throw e}
  }
 }
 prepare(sql){const raw=this.sqlite.prepare(sql);let args=[];return{bind(...values){args=values;return this},async first(){return raw.get(...args)||null},async all(){return{results:raw.all(...args)}},runSync(){return{meta:{changes:Number(raw.run(...args).changes)}}},async run(){return this.runSync()},async raw(){return raw.all(...args).map(row=>Object.values(row))}}}
 async batch(statements){this.sqlite.exec('BEGIN');try{const result=[];for(const statement of statements)result.push(statement.runSync());this.sqlite.exec('COMMIT');return result}catch(e){this.sqlite.exec('ROLLBACK');throw e}}
 close(){this.sqlite.close()}
}
