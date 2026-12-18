package main

import (
	"net"
	"testing"
)

func TestOnlyPublicPeers(t *testing.T) {
	for ip, want := range map[string]bool{
		"8.8.8.8": true, "213.14.166.86": true,
		"192.168.1.146": false, "10.0.0.1": false, "127.0.0.1": false,
		"100.64.1.1": false, "169.254.1.1": false, "0.0.0.0": false,
		"224.0.0.1": false, "2001:db8::1": false,
	} {
		if got := public(net.ParseIP(ip)); got != want {
			t.Errorf("%s: got %v", ip, got)
		}
	}
}
