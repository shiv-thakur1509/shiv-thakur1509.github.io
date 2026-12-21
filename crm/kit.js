/* Prices, plans and business guide. Used by the CRM page here and copied into the OS. Change prices in `p`. */
const KIT={
 show:true, /* true = show price numbers and the discount on the website */
 offer:50, /* % off the first month for a new customer */
 cur:{INR:['en-IN',80],USD:['en-US',1],GBP:['en-GB',.8],EUR:['en-IE',.9],AED:['en-AE',3.7]}, /* number style, size of demo amounts */
 plans:[
  {id:'starter',name:'Starter',p:{INR:2800,USD:200,GBP:170,EUR:185,AED:750},line:'For one person who wants no lead forgotten.'},
  {id:'plus',name:'Plus',p:{INR:5600,USD:400,GBP:340,EUR:375,AED:1500},line:'For a team that talks to customers on WhatsApp.',top:1},
  {id:'pro',name:'Pro',p:{INR:11200,USD:680,GBP:580,EUR:650,AED:2550},line:'For a business that also runs Meta ads.'}],
 feats:[ /* label, Starter, Plus, Pro */
  ['Ready-made CRM for your business',1,1,1],['Leads board, green and red marking',1,1,1],['Follow-up dates and history',1,1,1],['Bookings, jobs or orders section',1,1,1],['Leads from your website form',1,1,1],
  ['Team members','1','5','15'],['Themes','10 plain','All 32','All 32'],['Changes to stages and fields','At set-up','Every month','Any time'],
  ['WhatsApp','Opens on your phone','Inbox in the CRM','Inbox and ready messages'],['Customer payments',0,1,1],['Meta ads dashboard',0,0,1],['Meta form leads arrive by themselves',0,0,1],['Monthly report',0,0,1],['Support','Email','WhatsApp','Priority WhatsApp']],
 sell:{starter:['Leads board with green and red marking','Follow-up dates and full history','Your bookings, jobs or orders','1 person, 10 themes'],plus:['Everything in Starter','WhatsApp inbox in the CRM','Customer payments, paid and waiting','5 people, all 32 themes'],pro:['Everything in Plus','Meta ads dashboard and form leads','Monthly report on leads and sales','15 people, priority support']},
 biz:{
  realestate:{use:['A buyer fills your ad form and lands under New with budget and area.','You call, mark them green and fix a site visit from the same card.','After the visit you move them to Booked and note the token payment.'],gain:['Serious buyers stand out from people just browsing','No site visit is forgotten','You see which ad brings buyers, not just calls']},
  dentist:{use:['A new patient asks about an implant on WhatsApp or your website.','The front desk books a slot and records the treatment plan and its cost.','Months later the patient shows up under Recalls, ready for a reminder.'],gain:['Fewer missed appointments with reminders','Old patients return for check-ups','Every open treatment plan is in one list']},
  cafe:{use:['Someone asks for a table of ten or office catering.','You confirm guests, date and value on one card.','After the visit they join Regulars with their favourite order.'],gain:['Big orders do not get lost in the rush','Party dates are clear for the whole team','Regulars feel remembered']},
  restaurant:{use:['A private dinner enquiry comes in from your ad or website.','You send a quote and move the card when they confirm.','The booking sits with the guest count and special requests.'],gain:['Event enquiries are followed up until a yes or no','The kitchen knows numbers early','Birthdays and anniversaries bring guests back']},
  gym:{use:['A visitor books a free trial from Instagram.','You note their goal and follow up the day after the trial.','Once they join, the renewal date is tracked with their plan.'],gain:['More trials are followed up','Renewals are called before they lapse','You know which offer fills classes']},
  salon:{use:['A bride or a new client asks for a price.','You book the service, the staff member and the time.','Packages show how many sittings are left.'],gain:['Fewer empty chairs with reminders','Staff see their own bookings','Quiet clients are easy to win back']},
  home:{use:['A customer reports a leak and the card is marked urgent.','You send a quote and assign a technician.','When the job is done, the invoice is tracked until it is paid.'],gain:['Urgent jobs are answered first','Quotes are chased until a yes or no','Unpaid invoices are visible at a glance']},
  retail:{use:['Someone asks if an item is in stock.','You note what they want and follow up when it arrives.','The order moves from Placed to Delivered on one board.'],gain:['Interested people are not forgotten','Orders and deliveries are in one place','The right customers hear about the right offer']},
  startup:{use:['A demo request arrives from your website.','You log the call, send the proposal and set the next step.','Won deals turn into projects and invoices.'],gain:['Every deal has a next step','Founders see the pipeline without asking','Projects, dates and invoices stay linked']},
  club:{use:['A group books a table for Saturday from your Instagram ad.','You confirm the minimum spend, take the deposit and note the promoter.','At the door each entry is counted by type, and the table tab closes into a GST bill.'],gain:['You know tonight\'s entries and cover revenue live','Tables, deposits and minimum spend are never missed','A nightly report shows bar, tables, expenses and profit']}}
};
/* ISO country codes; the currency falls back to US dollars */
const ISO='AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR VG BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NC NZ NI NE NG NU MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK KN LC VC SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VE VN VI YE ZM ZW'.split(' ');
const EURO='AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM XK'.split(' ');
const curOf=c=>c==='IN'?'INR':c==='GB'?'GBP':c==='AE'?'AED':EURO.includes(c)?'EUR':'USD';
const cName=(()=>{let d;try{d=new Intl.DisplayNames(['en'],{type:'region'})}catch(e){}return c=>{try{return d.of(c)}catch(e){return c}}})();
const money=(n,c)=>{const k=KIT.cur[c]?c:'INR',x=Number(n)||0;return new Intl.NumberFormat(KIT.cur[k][0],{style:'currency',currency:k,minimumFractionDigits:x%1?2:0,maximumFractionDigits:x%1?2:0}).format(x)};
const firstMonth=(n,off,c)=>{const x=Math.round(n*(100-off))/100;return c==='INR'||c==='AED'?Math.floor(x):x};
