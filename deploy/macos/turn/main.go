// A small TURN relay for running Tsuki Cinema on a Mac. It accepts the
// short-lived credentials that server.mjs hands out (TURN REST scheme) and
// only relays to public addresses, so it cannot be used to reach the LAN.
package main

import (
	"flag"
	"log"
	"net"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"

	"github.com/pion/logging"
	"github.com/pion/turn/v4"
)

var blocked = []string{"100.64.0.0/10", "192.0.0.0/24", "198.18.0.0/15", "240.0.0.0/4"}

func public(ip net.IP) bool {
	if ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() ||
		ip.IsMulticast() || ip.IsUnspecified() || ip.To4() == nil {
		return false
	}
	for _, cidr := range blocked {
		if _, n, _ := net.ParseCIDR(cidr); n.Contains(ip) {
			return false
		}
	}
	return true
}

func main() {
	external := flag.String("public-ip", "", "public IPv4 address of the router")
	port := flag.Int("port", 3478, "listening port (UDP and TCP)")
	min := flag.Int("min-port", 49160, "first relay port")
	max := flag.Int("max-port", 49200, "last relay port")
	secretFile := flag.String("secret-file", "", "file holding TURN_SECRET")
	flag.Parse()
	secret := os.Getenv("TURN_SECRET")
	if *secretFile != "" {
		data, err := os.ReadFile(*secretFile)
		if err != nil {
			log.Fatal(err)
		}
		secret = strings.TrimSpace(string(data))
	}
	relayIP := net.ParseIP(*external)
	if len(secret) < 32 || relayIP == nil || !public(relayIP) {
		log.Fatal("set TURN_SECRET (32+ chars) and -public-ip")
	}
	addr := "0.0.0.0:" + strconv.Itoa(*port)
	udp, err := net.ListenPacket("udp4", addr)
	if err != nil {
		log.Fatal(err)
	}
	tcp, err := net.Listen("tcp4", addr)
	if err != nil {
		log.Fatal(err)
	}
	relay := &turn.RelayAddressGeneratorPortRange{
		RelayAddress: relayIP,
		Address:      "0.0.0.0",
		MinPort:      uint16(*min),
		MaxPort:      uint16(*max),
	}
	allow := func(_ net.Addr, peer net.IP) bool {
		return public(peer)
	}
	logger := logging.NewDefaultLoggerFactory().NewLogger("turn")
	server, err := turn.NewServer(turn.ServerConfig{
		Realm:       "tsuki",
		AuthHandler: turn.LongTermTURNRESTAuthHandler(secret, logger),
		PacketConnConfigs: []turn.PacketConnConfig{{
			PacketConn: udp, RelayAddressGenerator: relay, PermissionHandler: allow,
		}},
		ListenerConfigs: []turn.ListenerConfig{{
			Listener: tcp, RelayAddressGenerator: relay, PermissionHandler: allow,
		}},
	})
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("TURN relay on %s, relaying via %s:%d-%d", addr, relayIP, *min, *max)
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop
	server.Close()
}
