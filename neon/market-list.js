// Each preset maps to an instrument, not a proxy labelled as a cash index.
export const catalog={
 crypto:{label:'Crypto',tint:'#ffbf65',kraken:true},
 spotfx:{label:'FX · Kraken',tint:'#66efbe',kraken:true,tickers:{
  EUR:['EUR/USD','Euro'],GBP:['GBP/USD','Pound sterling'],AUD:['AUD/USD','Australian dollar']}},
 goldtokens:{label:'Gold tokens',tint:'#ffce54',kraken:true,tickers:{
  PAXG:['PAXG/USD','PAX Gold'],XAUT:['XAUT/USD','Tether Gold']}},
 xstocks:{label:'Stock tokens',tint:'#74dfff',kraken:true,tickers:{
  AAPLx:['AAPLx/USD','Apple token'],NVDAx:['NVDAx/USD','Nvidia token'],MSFTx:['MSFTx/USD','Microsoft token'],
  TSLAx:['TSLAx/USD','Tesla token'],GOOGLx:['GOOGLx/USD','Alphabet token'],AMZNx:['AMZNx/USD','Amazon token'],
  METAx:['METAx/USD','Meta token'],AMDx:['AMDx/USD','AMD token'],COINx:['COINx/USD','Coinbase token'],
  SPCXx:['SPCXx/USD','SpaceX token'],MSTRx:['MSTRx/USD','Strategy token'],INTCx:['INTCx/USD','Intel token'],
  CRCLx:['CRCLx/USD','Circle token'],HOODx:['HOODx/USD','Robinhood token'],SKHYx:['SKHYx/USD','SK hynix token'],
  SNDKx:['SNDKx/USD','SanDisk token'],USARx:['USARx/USD','USA Rare Earth token'],CRWDx:['CRWDx/USD','CrowdStrike token'],
  PLTRx:['PLTRx/USD','Palantir token'],AVGOx:['AVGOx/USD','Broadcom token']}},
 xfunds:{label:'ETF tokens',tint:'#c49cff',kraken:true,tickers:{
  QQQx:['QQQx/USD','QQQ token'],SPYx:['SPYx/USD','SPY token'],
  SOXLx:['SOXLx/USD','SOXL token'],GLDx:['GLDx/USD','GLD token'],SLVx:['SLVx/USD','SLV token'],VTIx:['VTIx/USD','VTI token']}},
 stocks:{label:'US stocks',tint:'#6feaff'},
 forex:{label:'Forex',tint:'#69f5c0',tickers:{
  EURUSD:['FX:EURUSD','Euro / US dollar'],GBPUSD:['FX:GBPUSD','Pound / US dollar'],USDJPY:['OANDA:USDJPY','US dollar / Yen'],
  USDSGD:['OANDA:USDSGD','US dollar / Singapore dollar'],USDCNH:['OANDA:USDCNH','US dollar / Offshore yuan'],AUDUSD:['OANDA:AUDUSD','Australian dollar / USD'],USDCHF:['FX:USDCHF','US dollar / Swiss franc'],
  USDCAD:['FX:USDCAD','US dollar / Canadian dollar'],EURJPY:['FX:EURJPY','Euro / Yen'],EURGBP:['FX:EURGBP','Euro / Pound']}},
 commodities:{label:'Commodities',tint:'#ff9776',tickers:{
  GOLD:['TVC:GOLD','Gold'],SILVER:['TVC:SILVER','Silver'],USOIL:['TVC:USOIL','WTI crude oil'],NATGASUSD:['OANDA:NATGASUSD','Natural gas CFD'],UKOIL:['TVC:UKOIL','Brent crude oil']}},
 indices:{label:'Index CFDs',tint:'#bca6ff',tickers:{
  SPX500USD:['OANDA:SPX500USD','US 500 CFD'],NAS100USD:['OANDA:NAS100USD','US Tech 100 CFD'],US30USD:['OANDA:US30USD','US Wall St 30 CFD'],
  SG30SGD:['OANDA:SG30SGD','Singapore 30 CFD'],HK33HKD:['OANDA:HK33HKD','Hong Kong 33 CFD'],JP225USD:['OANDA:JP225USD','Japan 225 CFD'],
  UK100GBP:['OANDA:UK100GBP','UK 100 CFD'],AU200AUD:['OANDA:AU200AUD','Australia 200 CFD']}},
 funds:{label:'ETFs',tint:'#8ebaff',delayed:true,tickers:{
  SPY:['AMEX:SPY','S&P 500 ETF'],QQQ:['NASDAQ:QQQ','Nasdaq 100 ETF'],DIA:['AMEX:DIA','Dow Jones ETF'],
  IWM:['AMEX:IWM','Russell 2000 ETF'],GLD:['AMEX:GLD','Gold ETF'],SLV:['AMEX:SLV','Silver ETF']}},
 bonds:{label:'Bond ETFs',tint:'#f2a2eb',delayed:true,tickers:{
  TLT:['NASDAQ:TLT','US Treasury 20+ yr ETF'],IEF:['NASDAQ:IEF','US Treasury 7–10 yr ETF'],SHY:['NASDAQ:SHY','US Treasury 1–3 yr ETF']}}
}
export const coins={
 BTC:'Bitcoin',ETH:'Ethereum',SOL:'Solana',XRP:'XRP',ADA:'Cardano',LINK:'Chainlink',
 DOGE:'Dogecoin',LTC:'Litecoin',AVAX:'Avalanche',DOT:'Polkadot',XLM:'Stellar',SUI:'Sui',
 BCH:'Bitcoin Cash',SHIB:'Shiba Inu',PEPE:'Pepe',UNI:'Uniswap',AAVE:'Aave',ATOM:'Cosmos',NEAR:'NEAR Protocol',
 TRX:'TRON',USDT:'Tether',USDC:'USDC',BNB:'BNB',TON:'Toncoin',HYPE:'Hyperliquid',INJ:'Injective',
 ETC:'Ethereum Classic',ZEC:'Zcash',XMR:'Monero',TAO:'Bittensor',RENDER:'Render',FIL:'Filecoin',
 ICP:'Internet Computer',ALGO:'Algorand',HBAR:'Hedera',WLD:'Worldcoin',ARB:'Arbitrum',OP:'Optimism',
 STRK:'Starknet',PENGU:'Pudgy Penguins',DASH:'Dash',PUMP:'Pump.fun',ENA:'Ethena',ZRO:'LayerZero',
 QNT:'Quant',GRASS:'Grass',MON:'Monad',KAS:'Kaspa',ONDO:'Ondo',VIRTUAL:'Virtuals Protocol',
 AERO:'Aerodrome Finance',WIF:'dogwifhat',JUP:'Jupiter',FET:'Artificial Superintelligence Alliance',
 POL:'Polygon',SKY:'Sky',CRV:'Curve DAO',JTO:'Jito',FLR:'Flare',ZRX:'0x Protocol',TIA:'Celestia',
 ARKM:'Arkham',BAT:'Basic Attention Token',XDC:'XDC Network',MANA:'Decentraland',RAY:'Raydium',
 SEI:'Sei',RUNE:'THORChain',BONK:'Bonk',PENDLE:'Pendle',STX:'Stacks',GRT:'The Graph',APT:'Aptos'
}
const cryptoRows=symbols=>symbols.map(symbol=>['crypto',symbol])
const pairs=kind=>Object.keys(catalog[kind].tickers).map(symbol=>[kind,symbol])
// Keep each 7.6 preset in positions 01–50. A shared second half lets visitors
// switch between Live and Mixed without moving the new instruments.
const extra=cryptoRows(Object.keys(coins).slice(6,36))
const additions=[
 ...pairs('xstocks').slice(9),...pairs('xfunds').slice(2),
 ...cryptoRows(Object.keys(coins).slice(38))
]
export const layout=[
 ['crypto','BTC'],['stocks','AAPL'],['stocks','NVDA'],['stocks','MSFT'],['stocks','TSLA'],
 ['crypto','ETH'],['crypto','SOL'],['crypto','XRP'],['crypto','ADA'],['crypto','LINK'],
 ['forex','EURUSD'],['forex','USDJPY'],['forex','GBPUSD'],['commodities','GOLD'],['commodities','USOIL'],
 ['indices','SPX500USD'],['indices','NAS100USD'],['bonds','TLT'],['funds','SPY'],['funds','QQQ'],
 ...extra,...additions
]
export const liveLayout=[
 ...cryptoRows(['BTC','ETH']),...pairs('xstocks').slice(0,4),
 ...cryptoRows(['SOL','XRP','ADA','LINK']),...pairs('spotfx'),...pairs('goldtokens'),
 ...pairs('xstocks').slice(4,9),...pairs('xfunds').slice(0,2),...extra.slice(0,28),...additions
]
export const number=i=>String(i+1).padStart(2,'0')
