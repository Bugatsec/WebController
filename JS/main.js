var webhookUrl = "";

function val(id){
	return $("#"+id).val();
}

function senddata(data){
	if(!webhookUrl){
		return;
	}
	$("iframe").attr("src",webhookUrl+data);
}

$(document).ready(function(){
	$(".title").append("<br>");
	$("button").before("<br>");
	$(".xy").trigger("click");
	$("#simple").trigger("click");
	$("iframe").hide();

	$.ajax({
		url: "/api/config",
		method: "GET",
		cache: false,
		dataType: "json"
	}).done(function(response){
		webhookUrl = response.webhookUrl;
	}).fail(function(){
		window.location.replace("/");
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
