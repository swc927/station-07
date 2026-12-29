import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {writeFile,chmod} from 'node:fs/promises'
import {resolve} from 'node:path'

// Keep Chrome native even when a translated Node process starts it on Apple silicon.
export async function launch(){
 const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
 if(process.env.CHROME_PATH)return chromium.launch({executablePath:process.env.CHROME_PATH})
 if(process.platform==='darwin'&&process.arch==='x64'&&existsSync(chrome)){
  const {spawnSync}=await import('node:child_process')
  if(spawnSync('sysctl',['-n','hw.optional.arm64'],{encoding:'utf8'}).stdout.trim()==='1'){
   const shim=resolve('dist/native-chrome')
   await writeFile(shim,'#!/bin/sh\nexec /usr/bin/arch -arm64 "' + chrome + '" "$@"\n')
   await chmod(shim,0o700)
   return chromium.launch({executablePath:shim})
  }
 }
 return chromium.launch({channel:'chrome'})
}
