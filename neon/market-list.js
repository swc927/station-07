// Each preset maps to an instrument, not a proxy labelled as a cash index.
export const catalog={
 crypto:{label:'Crypto',tint:'#ffbf65'},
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
export const layout=[
 ['crypto','BTC'],['stocks','AAPL'],['stocks','NVDA'],['stocks','MSFT'],['stocks','TSLA'],
 ['crypto','ETH'],['crypto','SOL'],['crypto','XRP'],['crypto','ADA'],['crypto','LINK'],
 ['forex','EURUSD'],['forex','USDJPY'],['forex','GBPUSD'],['commodities','GOLD'],['commodities','USOIL'],
 ['indices','SPX500USD'],['indices','NAS100USD'],['bonds','TLT'],['funds','SPY'],['funds','QQQ']
]
export const number=i=>String(i+1).padStart(2,'0')
