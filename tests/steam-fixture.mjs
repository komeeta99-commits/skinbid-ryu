// Test-process preload only. Production server never imports this fixture.
const realFetch=globalThis.fetch;
globalThis.fetch=async (input, options)=>{
 const url=new URL(input);
 if(url.hostname==='steamcommunity.com'&&url.pathname.startsWith('/inventory/')){
   const id=url.pathname.includes('76561198000000001')?'101':'202';
   return Response.json({success:1,assets:[{assetid:id,classid:'1',instanceid:'0'}],descriptions:[{classid:'1',instanceid:'0',market_hash_name:'Test skin',tradable:1,marketable:1}]});
 }
 if(url.hostname==='steamcommunity.com'&&url.pathname==='/market/priceoverview/')return Response.json({success:true,median_price:'$12.34',lowest_price:'$10.00'});
 if(url.hostname==='steamcommunity.com')throw Error('Unexpected Steam request in test');
 return realFetch(input,options);
};
