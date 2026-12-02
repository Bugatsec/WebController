var webhookUrl = "";
var deviceUrls = [];
var activeDevice = 0;

function val(id){
	return $("#"+id).val();
}

function senddata(data){
	if(!webhookUrl){
		return;
	}
	$("iframe").attr("src",webhookUrl+data);
}

// ---- Multi-device switcher ----
// Only the device NAMES live in this browser's localStorage. The webhook
// URLs themselves never do - they come fresh from /api/config every load.
function deviceNames(){
	var names;
	try{
		names = JSON.parse(localStorage.getItem("wc_device_names") || "[]");
	}catch(e){
		names = [];
	}
	if(!Array.isArray(names)){ names = []; }
	return names;
}

function deviceName(i){
	var names = deviceNames();
	return (names[i] && String(names[i]).trim()) || ("Device " + (i+1));
}

function saveDeviceName(i, name){
	var names = deviceNames();
	names[i] = name;
	try{
		localStorage.setItem("wc_device_names", JSON.stringify(names));
	}catch(e){}
}

function loadActiveDevice(){
	var saved = 0;
	try{
		saved = parseInt(localStorage.getItem("wc_active_device"), 10);
	}catch(e){}
	if(!Number.isFinite(saved) || saved < 0){ saved = 0; }
	return saved;
}

function saveActiveDevice(i){
	try{
		localStorage.setItem("wc_active_device", String(i));
	}catch(e){}
}

// Switching devices only toggles which button has the "active" class -
// it never tears down and rebuilds the button row. Rebuilding on every
// click used to break double-click-to-rename (the old approach): the
// buttons got replaced mid-gesture, so this also drops double-click in
// favor of a dedicated rename icon, which works on phones too.
function setActiveDevice(i){
	if(i < 0 || i >= deviceUrls.length){ return; }
	activeDevice = i;
	webhookUrl = deviceUrls[i];
	saveActiveDevice(i);
	$("#deviceswitcher .devicebtn").removeClass("active").eq(i).addClass("active");
}

function renameDevice(i){
	var current = deviceName(i);
	var next = window.prompt("Rename this device", current);
	if(next !== null && next.trim()){
		saveDeviceName(i, next.trim());
		$("#deviceswitcher .devicebtn").eq(i).find(".devicebtn-label").text(next.trim());
	}
}

function renderDeviceSwitcher(){
	var wrap = $("#deviceswitcher");
	if(deviceUrls.length < 2){
		wrap.hide();
		return;
	}
	wrap.empty().show();
	for(var i=0;i<deviceUrls.length;i++){
		(function(i){
			var row = $("<span>").addClass("devicebtn");
			if(i === activeDevice){ row.addClass("active"); }
			var label = $("<span>").addClass("devicebtn-label").text(deviceName(i));
			label.on("click", function(){ setActiveDevice(i); });
			var rename = $("<span>").addClass("devicebtn-rename").attr("title","Rename").text("✎");
			rename.on("click", function(e){ e.stopPropagation(); renameDevice(i); });
			row.append(label).append(rename);
			wrap.append(row);
		})(i);
	}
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
		linkStatus("Not connected yet, try again in a moment",true);
		return;
	}
	senddata("?Tempvar=openurl&linkurl="+encodeURIComponent(parsed.href));
	linkStatus("Sent to phone \u2713");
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
		findStatus("Not connected yet, try again in a moment",true);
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
		findStatus("Not connected yet, try again in a moment",true);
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
		findStatus("Not connected yet, try again in a moment",true);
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
		authStatus("Not connected yet, try again in a moment",true);
		return;
	}
	senddata("?Tempvar=authuser&authtitle="+encodeURIComponent(t)+"&authdesc="+encodeURIComponent(d||" "));
	authStatus("Sent. The phone is now locked until authenticated");
}

// Emergency exit: stops the prompt and gives touches back
function authcancel(){
	if(!webhookUrl){
		authStatus("Not connected yet, try again in a moment",true);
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
		audioStatus("Not connected yet, try again in a moment",true);
		return;
	}
	senddata("?Tempvar=playurl&audiourl="+encodeURIComponent(u));
	audioStatus("Sent to phone \u2713");
}

$(document).ready(function(){
	$(".xy").trigger("click");
	$("#simple").trigger("click");
	$("iframe").hide();

	$.ajax({
		url: "/api/config",
		method: "GET",
		cache: false,
		dataType: "json"
	}).done(function(response){
		deviceUrls = response.webhookUrls && response.webhookUrls.length ? response.webhookUrls : [response.webhookUrl];
		var saved = loadActiveDevice();
		if(saved >= deviceUrls.length){ saved = 0; }
		activeDevice = saved;
		webhookUrl = deviceUrls[activeDevice];
		renderDeviceSwitcher();
	}).fail(function(){
		window.location.replace("/");
	});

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

	$("#logout").click(function(){
		$.ajax({
			url: "/api/logout",
			method: "POST"
		}).always(function(){
			window.location.replace("/");
		});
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
