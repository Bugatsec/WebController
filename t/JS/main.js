// Standalone static controller - no login, no server, no Vercel env vars.
// Everything (webhook URLs, device names) lives only in THIS browser's
// localStorage. Nothing here is ever sent anywhere except straight to the
// MacroDroid webhook URL the person typed in themselves.

var webhookUrl = "";
var devices = [];
var activeDevice = 0;

var DEVICES_KEY = "wct_devices";
var ACTIVE_KEY = "wct_active";

function val(id){
	return $("#"+id).val();
}

function senddata(data){
	if(!webhookUrl){
		deviceStatus("No device set up yet - use + Add Device above", true);
		return;
	}
	$("iframe").attr("src",webhookUrl+data);
}

// ---- Device storage (localStorage only) ----
function loadDevices(){
	var list;
	try{
		list = JSON.parse(localStorage.getItem(DEVICES_KEY) || "[]");
	}catch(e){
		list = [];
	}
	if(!Array.isArray(list)){ list = []; }
	return list;
}

function saveDevices(list){
	devices = list;
	try{
		localStorage.setItem(DEVICES_KEY, JSON.stringify(list));
	}catch(e){}
}

function loadActive(){
	var saved = 0;
	try{
		saved = parseInt(localStorage.getItem(ACTIVE_KEY), 10);
	}catch(e){}
	if(!Number.isFinite(saved) || saved < 0){ saved = 0; }
	return saved;
}

function saveActive(i){
	activeDevice = i;
	try{
		localStorage.setItem(ACTIVE_KEY, String(i));
	}catch(e){}
}

function normalizeUrl(u){
	u = String(u || "").trim();
	u = u.replace(/^['"]+|['"]+$/g, "").trim();
	u = u.replace(/[?&]+$/, "").replace(/\/+$/, "");
	if(!u){ return ""; }
	if(!/^https?:\/\//i.test(u)){
		u = "https://" + u.replace(/^\/+/, "");
	}
	return u;
}

function deviceStatus(text, bad){
	$("#devicestatus").text(text).toggleClass("bad", !!bad);
}

// Prompts for a webhook URL and a name, validates, returns {name,url} or null if cancelled
function promptForDevice(defaultName, prefillUrl, prefillName){
	var url = window.prompt("MacroDroid webhook URL for this device\n(found in the macro's Webhook trigger, looks like\nhttps://trigger.macrodroid.com/<device-id>/enablewebhook)", prefillUrl || "");
	if(url === null){ return null; }
	url = normalizeUrl(url);
	if(!url){
		window.alert("That doesn't look like a webhook URL - nothing was saved.");
		return null;
	}
	var name = window.prompt("Name this device (so you can tell it apart later)", prefillName || defaultName || "");
	if(name === null || !name.trim()){ name = defaultName || "Device"; }
	return { name: name.trim(), url: url };
}

function addDeviceFlow(){
	var d = promptForDevice("Device " + (devices.length + 1));
	if(!d){ return; }
	var list = loadDevices();
	list.push(d);
	saveDevices(list);
	saveActive(list.length - 1);
	webhookUrl = d.url;
	renderDeviceBar();
	deviceStatus("Added “" + d.name + "” ✓");
}

function editDeviceFlow(i){
	var current = devices[i];
	var d = promptForDevice(current.name, current.url, current.name);
	if(!d){ return; }
	var list = loadDevices();
	list[i] = d;
	saveDevices(list);
	if(i === activeDevice){ webhookUrl = d.url; }
	renderDeviceBar();
	deviceStatus("Saved “" + d.name + "” ✓");
}

function removeDevice(i){
	var list = loadDevices();
	if(!window.confirm('Remove "' + (list[i] && list[i].name) + '"? This only removes it from this browser.')){
		return;
	}
	list.splice(i, 1);
	saveDevices(list);
	var newActive = loadActive();
	if(newActive >= list.length){ newActive = list.length - 1; }
	if(newActive < 0){ newActive = 0; }
	saveActive(newActive);
	webhookUrl = list.length ? list[newActive].url : "";
	renderDeviceBar();
}

// Switching only toggles the "active" class - it never rebuilds the whole
// row, so this stays reliable even mid-gesture (tap, rename, etc.)
function setActiveDevice(i){
	if(i < 0 || i >= devices.length){ return; }
	activeDevice = i;
	webhookUrl = devices[i].url;
	saveActive(i);
	$("#devicebar .devicebtn").removeClass("active").eq(i).addClass("active");
}

function renderDeviceBar(){
	devices = loadDevices();
	var bar = $("#devicebar");
	bar.empty();

	if(devices.length === 0){
		bar.append($("<span>").addClass("hint").text("No device set up yet in this browser."));
	}else{
		activeDevice = loadActive();
		if(activeDevice >= devices.length){ activeDevice = 0; }
		webhookUrl = devices[activeDevice].url;

		for(var i=0;i<devices.length;i++){
			(function(i){
				var row = $("<span>").addClass("devicebtn");
				if(i === activeDevice){ row.addClass("active"); }
				var label = $("<span>").addClass("devicebtn-label").text(devices[i].name);
				label.on("click", function(){ setActiveDevice(i); });
				var rename = $("<span>").addClass("devicebtn-rename").attr("title","Edit name/URL").text("✎");
				rename.on("click", function(e){ e.stopPropagation(); editDeviceFlow(i); });
				var remove = $("<span>").addClass("devicebtn-remove").attr("title","Remove").text("✕");
				remove.on("click", function(e){ e.stopPropagation(); removeDevice(i); });
				row.append(label).append(rename).append(remove);
				bar.append(row);
			})(i);
		}
	}

	var add = $("<button>").addClass("button devicebtn-add").text("+ Add Device");
	add.on("click", addDeviceFlow);
	bar.append(add);
}

function linkStatus(text,bad){
	$("#linkstatus").text(text).toggleClass("bad",!!bad);
}

// Opens a link in Chrome on the phone (YouTube links also get autoplay)
function openlink(){
	var u=$.trim(val("linkurl"));
	if(!u){
		linkStatus("Enter a link first",true);
		return;
	}
	if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)){
		u="https://"+u;
	}
	var parsed;
	try{
		parsed=new URL(u);
	}catch(e){
		linkStatus("That does not look like a valid link",true);
		return;
	}
	if(!/^https?:$/.test(parsed.protocol)){
		linkStatus("Only http:// and https:// links are supported",true);
		return;
	}
	if(/(^|\.)(youtube\.com|youtu\.be)$/i.test(parsed.hostname) && !parsed.searchParams.has("autoplay")){
		parsed.searchParams.set("autoplay","1");
	}
	if(!webhookUrl){
		linkStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=openurl&linkurl="+encodeURIComponent(parsed.href));
	linkStatus("Sent to phone ✓");
}

function findStatus(text,bad){
	$("#findstatus").text(text).toggleClass("bad",!!bad);
}

function isValidEmail(e){
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

// Rings, vibrates and flashes the torch on the phone. Also still fires by
// texting the phone "Where is my phone?" - unlocking the phone stops it either way.
function ringPhone(){
	if(!webhookUrl){
		findStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=ringphone");
	findStatus("Ringing the phone ✓ (unlock it to stop)");
}

// Asks the phone for its current location and emails it to the address typed below
function getLocation(){
	var e=$.trim(val("destemail"));
	if(!isValidEmail(e)){
		findStatus("Enter a valid email address first",true);
		return;
	}
	if(!webhookUrl){
		findStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=getlocation&destemail="+encodeURIComponent(e));
	findStatus("Location requested ✓ check "+e);
}

// Takes a front-camera selfie on the phone and emails it to the address typed below
function getSelfie(){
	var e=$.trim(val("destemail"));
	if(!isValidEmail(e)){
		findStatus("Enter a valid email address first",true);
		return;
	}
	if(!webhookUrl){
		findStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=getselfie&destemail="+encodeURIComponent(e));
	findStatus("Selfie requested ✓ check "+e);
}

function authStatus(text,bad){
	$("#authstatus").text(text).toggleClass("bad",!!bad);
}

// Phone shows a fingerprint/PIN prompt with this title and description and blocks touches until it passes
function authuser(){
	var t=$.trim(val("authtitle"));
	var d=$.trim(val("authdesc"));
	if(!t){
		authStatus("Enter a title first",true);
		return;
	}
	if(!webhookUrl){
		authStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=authuser&authtitle="+encodeURIComponent(t)+"&authdesc="+encodeURIComponent(d||" "));
	authStatus("Sent. The phone is now locked until authenticated");
}

// Emergency exit: stops the prompt and gives touches back
function authcancel(){
	if(!webhookUrl){
		authStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=authcancel");
	authStatus("Unblock sent");
}

function audioStatus(text,bad){
	$("#audiostatus").text(text).toggleClass("bad",!!bad);
}

// Sends a link to the phone: it downloads the file and plays it
function playurl(){
	var u=$.trim(val("audiourl"));
	if(!/^https?:\/\/\S+$/i.test(u)){
		audioStatus("Enter a full link starting with http:// or https://",true);
		return;
	}
	if(!webhookUrl){
		audioStatus("No device set up yet - use + Add Device above",true);
		return;
	}
	senddata("?Tempvar=playurl&audiourl="+encodeURIComponent(u));
	audioStatus("Sent to phone ✓");
}

$(document).ready(function(){
	$(".xy").trigger("click");
	$("#simple").trigger("click");
	$("iframe").hide();

	renderDeviceBar();
	if(devices.length === 0){
		deviceStatus("Tap + Add Device to get started");
	}

	$("#authdesc, #authtitle").on("keydown",function(e){
		if(e.key==="Enter"){ authuser(); }
	});

	$("#linkurl").on("keydown",function(e){
		if(e.key==="Enter"){ openlink(); }
	});

	$("#destemail").on("keydown",function(e){
		if(e.key==="Enter"){ getLocation(); }
	});

	$("#audiourl").on("keydown",function(e){
		if(e.key==="Enter"){ playurl(); }
	});
})
$(".xy").click(function(){
	$("section").hide();
	$("#xy").show();
	$("[type='button']").removeClass("selected");
	$(this).addClass("selected");
})
$(".text").click(function(){
	$("section").hide();
	$("#text").show();
	$("[type='button']").removeClass("selected");
	$(this).addClass("selected");
})
$(".gesture").click(function(){
	$("section").hide();
	$("#gesture").show();
	$("[type='button']").removeClass("selected");
	$(this).addClass("selected");
})
$(".id").click(function(){
	$("section").hide();
	$("#id").show();
	$("[type='button']").removeClass("selected");
	$(this).addClass("selected");
})
$("#advanced").click(function(){
	$("#advancedvar").show();
	$("#simplevar").hide();
})
$("#simple").click(function(){
	$("#simplevar").show();
	$("#advancedvar").hide();
})
