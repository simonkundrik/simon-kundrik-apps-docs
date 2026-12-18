// Confirm the linked organiser pages before updating the review date or prices.
export const reviewed = '2026-12-18';
const sources = {
  "bristol": "https://www.bristol.gov.uk/st-nicholas-markets/trade-with-us/trade-bristol-indies-market",
  "bham": "https://www.oldprintworks.org/book/makers-market",
  "glasgow": "https://market.barrowland.co.uk/blogs/the-barras/pop-up-permanent",
  "belfast": "https://www.belfastcity.gov.uk/things-to-do/markets/st-george-s-market/traders-and-trading-at-st-george-s-market",
  "york": "https://www.makeityork.com/markets/shambles-market/become-a-trader/",
  "london": "https://portobellofashionmarket.com/trade.html",
  "lower": "https://www.lowermarshmarket.com/apply",
  "wales": "https://valefarmersmarket.com/trader-registration/",
  "faversham": "https://favershammarket.org/become-a-trader/",
  "leicester": "https://www.leicester.gov.uk/business-and-licences/business-start-and-growth-leicester/trading-leicester-market",
  "sheffield": "https://www.sheffieldmarkets.com/trade-us",
  "wild": "https://www.wildivymarkets.co.uk/applications",
  "swansea": "https://www.swanseabaystreetmarkets.co.uk/faq/",
  "causeway": "https://causewaycoastandglens.gov.uk/work/town-and-village-management/causeway-speciality-market",
  "newry": "https://www.newrymournedown.org/newryvarietymarket",
  "manc": "https://www.manchester.gov.uk/markets/sell-to-customers/casual-trading2/occupancy-charges",
  "street": "https://www.bristol.gov.uk/st-nicholas-markets/trade-with-us/trade-street-food-market",
  "edin": "https://www.edinburghfarmersmarket.co.uk/contact-us/",
  "suffolk": "https://www.westsuffolk.gov.uk/Business/Market-trading/",
  "ely": "https://elymarkets.co.uk/sell-with-us/",
  "durham": "https://durhammarkets.co.uk/become-a-trader/",
  "manchester": "https://www.manchester.gov.uk/markets/sell-to-customers/casual-trading2",
  "swanhome": "https://www.swanseabaystreetmarkets.co.uk/",
  "durSat": "https://durhammarkets.co.uk/saturday-outdoor-market/"
};

export const categories = {
  craft: 'Art & craft', fashion: 'Clothing', vintage: 'Vintage & resale',
  produce: 'Food & produce', hot: 'Street food', general: 'General goods'
};

// One entry per market. Each rate applies only to its listed days, with
// Monday = 1 through Sunday = 7. Prices in pence, null means ask organiser.
// A third item on a rate narrows its categories. Empty days mean variable dates.
function market(name, town, region, types, rates, note, info, extra, from = false) {
  return {name,town,region,types:types.split(' '),note,url:sources[info],extra:sources[extra],from,
    rates:rates.map(([days,pence,tags]) => ({days,pence,types:(tags || types).split(' ')}))};
}

export const markets = [
  market('The Old Print Works', 'Birmingham', 'West Midlands', 'craft', [['6',500]],
    'Balsall Heath makers’ market on the second Saturday of the month. Handmade work only. Local and sustainable makers are especially welcome.', 'bham', null, true),
  market('Barras Market', 'Glasgow', 'Scotland', 'general', [['67',1500]],
    'Weekend pop-up stalls run from 10am to 4pm. Contact the market team about your product and preferred weekend.', 'glasgow'),
  market('Lower Marsh Market', 'London', 'London', 'craft', [['1235',1600]],
    'Craft rate for non-food makers near Waterloo. Expect a minimum of ten days a month. Storage or electricity can cost extra.', 'lower'),
  market('Newry Variety Market', 'Newry', 'Northern Ireland', 'craft produce', [['46',2500]],
    'Outdoor stalls start at £25 and covered stalls at £29. Ask the market clerk on arrival. Local gifts, crafts and confectionery feature here.', 'newry', null, true),
  market('Bristol Indies’ Market', 'Bristol', 'South West', 'craft fashion vintage', [['12345',2275],['6',3412]],
    'Outdoor pitches on Corn Street and Wine Street for art, photography and vintage clothing. Casual spaces are allocated in arrival order.', 'bristol'),
  market('Best of Faversham', 'Faversham', 'South East', 'craft produce', [['6',2500]],
    'First and third Saturdays from February to December. Make your own goods within 15 miles of Faversham. Casual rate includes a shared gazebo.', 'faversham'),
  market('Portobello Green Market', 'London', 'London', 'vintage fashion craft', [['57',3000,'vintage'],['6',5000]],
    'Vintage and antiques on Friday, flea stalls on Sunday. Saturday also welcomes fashion and art. These are single-day rates.', 'london'),
  market('St George’s Market', 'Belfast', 'Northern Ireland', 'produce', [['567',null]],
    'The council lists selected food categories, including bakery products, cheese, preserves and fresh produce. Ask which weekend days suit your goods.', 'belfast'),
  market('Shambles Market', 'York', 'Yorkshire', 'craft general', [['1234',2652],['57',3183],['6',4244]],
    'Check the exclusions before applying. Jewellery, crochet, stationery and several other categories are currently restricted. No second-hand goods.', 'york'),
  market('Mumbles Market', 'Swansea', 'Wales', 'craft produce', [['6',6600]],
    'Dairy Car Park, Mumbles. Selected Saturdays. Full pitch includes a gazebo. Bring a table. Power costs extra.', 'swansea', 'swanhome'),
  market('Street Food Market', 'Bristol', 'South West', 'hot', [['5',4550]],
    'Friday lunch service on Wine Street from 11am to 2.30pm. The application asks for a food hygiene certificate.', 'street'),
  market('Gorton Pop-up Market', 'Manchester', 'North West', 'general vintage', [['1356',1985]],
    'Single outdoor gazebo rate. Register for casual trading. A double gazebo is £37.80 and an extra table is £2.', 'manchester', 'manc'),
  market('Causeway Speciality Market', 'Coleraine', 'Northern Ireland', 'craft produce', [['6',null]],
    'Usually the second Saturday at the Town Hall, with extra dates. Sell goods you grow, prepare or substantially make yourself.', 'causeway'),
  market('Vale of Glamorgan Farmers’ Market', 'Cowbridge', 'Wales', 'produce', [['6',null]],
    'Saturday mornings at Arthur John Car Park. Select your preferred Saturdays when registering. A joining fee applies after approval.', 'wales'),
  market('Saturday Outdoor Market', 'Durham', 'North East', 'fashion general produce hot', [['6',null]],
    'Weekly stalls in the Market Place. Check the current traders first because organisers aim to avoid duplicate products.', 'durham', 'durSat'),
  market('Longsight Market', 'Manchester', 'North West', 'general vintage', [['2',3242],['3',3931],['4',1725],['5',3212],['6',4374]],
    'Mixed trading on Tuesday and Thursday. General trading on Wednesday, Friday and Saturday. Confirm which day accepts your stock.', 'manchester', 'manc'),
  market('Ely Craft, Food & Vintage Market', 'Ely', 'East of England', 'craft produce vintage', [['6',null]],
    'Choose the Saturday market on the trader form. Include details of your products and stall setup.', 'ely'),
  market('Edinburgh Farmers’ Market', 'Edinburgh', 'Scotland', 'produce', [['6',null]],
    'For local farmers and makers using local farm produce. Primary producers in the EH postcode area get priority. Some categories have a waiting list.', 'edin'),
  market('Marina Market', 'Swansea', 'Wales', 'craft produce', [['7',6600]],
    'Selected Sundays at Dylan Thomas Square. Full pitch includes a gazebo. Bring a table and budget separately for power.', 'swansea', 'swanhome'),
  market('Leicester Market', 'Leicester', 'East Midlands', 'produce vintage general', [['',1316]],
    'Casual stalls during redevelopment. Check dates with the council. Second-hand items and some ready-to-eat food are permitted. No hot food preparation.', 'leicester'),
  market('Moor Market day lets', 'Sheffield', 'Yorkshire', 'craft', [['',null]],
    'Ask about a barrow or a one-day indoor stall. Handmade products are preferred. Avoid competing directly with a permanent trader.', 'sheffield'),
  market('Faversham Charter Market', 'Faversham', 'South East', 'general', [['2',1000],['5',2000]],
    'Casual prices for a 10 ft pitch. Gazebo hire adds £10. Saturday pitches are waitlisted and excluded here.', 'faversham'),
  market('Wild Ivy at Drygate', 'Glasgow', 'Scotland', 'craft', [['',6000]],
    'Artisan market with a 6 ft table and chair. Choose a date through the organiser’s Eventaly application.', 'wild'),
  market('Wild Ivy at Gamble Halls', 'Gourock', 'Scotland', 'craft', [['',4700]],
    'The fee covers a 6 ft by 1.5 ft table and a chair. Check the event calendar before applying.', 'wild'),
  market('Wild Ivy at Barrfields Theatre', 'Largs', 'Scotland', 'craft', [['',5500]],
    'Artisan stalls with a 6 ft by 2 ft table and chair. Apply for individual dates through Eventaly.', 'wild'),
  // West Suffolk quotes frontage by the foot. These are ten-foot examples.
  ...[
    ['Brandon',[['4',700]]],
    ['Bury St Edmunds',[['36',3000]]],
    ['Haverhill',[['5',1350],['6',1560]]],
    ['Mildenhall',[['5',1500]]],
    ['Newmarket',[['26',1400]]]
  ].map(([town,rates]) => market(town + ' Market',town,'East of England','general',rates,
    'Estimate for 10 ft of frontage at the published per-foot rate. Supply your own stall. Confirm product suitability and any power or vehicle costs.', 'suffolk'))
];
